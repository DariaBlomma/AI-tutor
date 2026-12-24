package com.aitutor.backend.services.task;

import com.aitutor.backend.entities.Task;
import com.aitutor.backend.entities.TaskItem;
import com.aitutor.backend.enums.TaskMechanic;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * Строит превью задания для отображения в общем списке банка заданий.
 * Зависит от содержимого:
 * - пропуски (WORD_FORMATION, GAP_FILL) — первые несколько prompt'ов с "___";
 *   если в data есть options (список-подсказка), они дописываются через " / " после prompt;
 *   у GAP_FILL банк слов (tasks.context.wordBank) идёт дополнительной строкой «Слова: …»;
 * - форматы с материалом/вариантами (TFNS, MATCHING) — первые несколько утверждений/текстов пунктов;
 * - устный диалог-расспрос (SPEAKING_QUESTIONS) — первые несколько вопросов;
 * - устное интервью (SPEAKING_INTERVIEW) — пунктов нет, превью строится из расшифровки записи
 *   (tasks.context.transcript): первые строки — вопросы интервьюера.
 */
@Component
public class TaskPreviewBuilder {

    private static final int MAX_LINES = 3;
    private static final int MAX_LINE_LENGTH = 120;
    // Разделитель подсказок-опций при отображении (решение по UX: варианты через слэш).
    private static final String OPTIONS_SEPARATOR = " / ";

    // Единый ObjectMapper внедряется из контекста (поток-безопасен), а не создаётся на каждый пункт.
    private final ObjectMapper objectMapper;

    public TaskPreviewBuilder(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public String build(Task task, List<TaskItem> items, String contextJson) {
        TaskMechanic mechanic = task.getMechanic();
        // Устное «Интервью»: пунктов нет — материал (аудио + расшифровка) в tasks.context,
        // превью строим из расшифровки записи (вопросы интервьюера); каждая строка — truncate.
        if (mechanic == TaskMechanic.SPEAKING_INTERVIEW) {
            return numberedPreview(interviewQuestions(transcriptLines(transcriptFrom(contextJson)))
                    .stream()
                    .map(this::truncate)
                    .toList());
        }
        // Задание ручной проверки с текстом (монолог — rich, чтение вслух и письмо — обычный):
        // пунктов нет, превью — первые строки текста задания из tasks.context.description.
        if (mechanic == TaskMechanic.SPEAKING_MONOLOGUE || mechanic == TaskMechanic.READING_ALOUD
                || mechanic == TaskMechanic.PERSONAL_LETTER) {
            return numberedPreview(transcriptLines(descriptionFrom(contextJson))
                    .stream()
                    .map(this::truncate)
                    .toList());
        }
        // Эссе: пунктов нет, превью — первые строки описания первого варианта (таблица).
        if (mechanic == TaskMechanic.ESSAY) {
            return numberedPreview(transcriptLines(essayDescriptionFrom(contextJson))
                    .stream()
                    .map(this::truncate)
                    .toList());
        }
        if (items == null || items.isEmpty()) {
            return null;
        }
        List<String> lines = new ArrayList<>();
        for (TaskItem item : items) {
            lines.add(lineFor(item, mechanic));
        }
        // Банк слов gap fill (tasks.context.wordBank) — дополнительной строкой после пунктов.
        if (mechanic == TaskMechanic.GAP_FILL) {
            String bank = wordBankFrom(contextJson);
            if (bank != null) {
                lines.add(bank);
            }
        }
        return numberedPreview(lines);
    }

    /**
     * Нумерованный список: строки вида "1. ...", "2. ..." — нумерация по позиции строки в задании
     * (пустые строки пропускаются, поэтому счётчик отдельный от индекса).
     */
    private String numberedPreview(List<String> lines) {
        StringBuilder sb = new StringBuilder();
        int shown = 0;
        for (int i = 0; i < lines.size() && shown < MAX_LINES; i++) {
            String line = lines.get(i);
            if (line == null || line.isBlank()) {
                continue;
            }
            if (!sb.isEmpty()) {
                sb.append('\n');
            }
            sb.append(i + 1).append(". ").append(line);
            shown++;
        }
        return sb.isEmpty() ? null : sb.toString();
    }

    private String lineFor(TaskItem item, TaskMechanic mechanic) {
        if (mechanic == null) {
            return truncate(item.getPrompt());
        }
        return switch (mechanic) {
            // GAP_FILL: к prompt дописываем необязательные подсказки-опции через слэш.
            case GAP_FILL -> truncate(withOptions(item.getPrompt(), item.getData()));
            case WORD_FORMATION -> truncate(item.getPrompt());
            // TFNS: показываем утверждение из prompt.
            // Механики ручной проверки без пунктов (интервью/монолог/чтение/письмо/эссе) сюда не доходит.
            case TFNS, SPEAKING_QUESTIONS, SPEAKING_INTERVIEW, SPEAKING_MONOLOGUE, READING_ALOUD,
                    PERSONAL_LETTER, ESSAY -> truncate(item.getPrompt());
            // MATCHING: prompt = NULL — показываем текст пункта из data.text.
            case MATCHING -> matchingLine(item);
        };
    }

    // "prompt (opt1 / opt2)" — options берутся из data JSONB; если их нет/парс упал — только prompt.
    private String withOptions(String prompt, String dataJson) {
        String base = prompt == null ? "" : prompt.strip();
        if (dataJson == null || dataJson.isBlank()) {
            return base;
        }
        try {
            JsonNode options = objectMapper.readTree(dataJson).path("options");
            if (!options.isArray() || options.isEmpty()) {
                return base;
            }
            StringBuilder joined = new StringBuilder();
            options.forEach(o -> {
                if (o.isTextual() && !o.asText().isBlank()) {
                    if (!joined.isEmpty()) {
                        joined.append(OPTIONS_SEPARATOR);
                    }
                    joined.append(o.asText().strip());
                }
            });
            return joined.isEmpty() ? base : base + " (" + joined + ")";
        } catch (Exception e) {
            return base;
        }
    }

    private String matchingLine(TaskItem item) {
        if (item.getPrompt() != null && !item.getPrompt().isBlank()) {
            return truncate(item.getPrompt());
        }
        try {
            JsonNode data = objectMapper.readTree(item.getData());
            String text = data.path("text").asText(null);
            return text != null ? truncate(text) : null;
        } catch (Exception e) {
            return null;
        }
    }

    // ---------- банк слов gap fill ----------

    /** Банк слов из tasks.context (type=TEXT, wordBank) одной строкой или null. */
    private String wordBankFrom(String contextJson) {
        if (contextJson == null || contextJson.isBlank()) {
            return null;
        }
        try {
            JsonNode bank = objectMapper.readTree(contextJson).path("wordBank");
            if (!bank.isArray() || bank.isEmpty()) {
                return null;
            }
            StringBuilder joined = new StringBuilder("Слова: ");
            bank.forEach(w -> {
                if (w.isTextual() && !w.asText().isBlank()) {
                    if (joined.length() > 7) { // уже есть слова после префикса «Слова: »
                        joined.append(", ");
                    }
                    joined.append(w.asText().strip());
                }
            });
            return joined.length() > 7 ? truncate(joined.toString()) : null;
        } catch (Exception e) {
            return null;
        }
    }

    // ---------- устное интервью: превью из расшифровки записи ----------

    /** Расшифровка записи из tasks.context (type=AUDIO) или null. */
    private String transcriptFrom(String contextJson) {
        if (contextJson == null || contextJson.isBlank()) {
            return null;
        }
        try {
            String transcript = objectMapper.readTree(contextJson).path("transcript").asText(null);
            return transcript != null && !transcript.isBlank() ? transcript : null;
        } catch (Exception e) {
            return null;
        }
    }

    /** Описание задания (rich-текст) из tasks.context (type=SPEAKING) или null. */
    private String descriptionFrom(String contextJson) {
        if (contextJson == null || contextJson.isBlank()) {
            return null;
        }
        try {
            String description = objectMapper.readTree(contextJson).path("description").asText(null);
            return description != null && !description.isBlank() ? description : null;
        } catch (Exception e) {
            return null;
        }
    }

    /** Описание варианта «Таблица» из tasks.context (type=ESSAY) или null. */
    private String essayDescriptionFrom(String contextJson) {
        if (contextJson == null || contextJson.isBlank()) {
            return null;
        }
        try {
            String description = objectMapper.readTree(contextJson).path("tableDescription").asText(null);
            return description != null && !description.isBlank() ? description : null;
        } catch (Exception e) {
            return null;
        }
    }

    /**
     * Текст расшифровки построчно. Расшифровка — HTML из Tiptap (абзацы-реплики) или старый
     * чистый текст с переносами: концы блоков и <br> превращаются в переводы строк,
     * остальные теги — в пробелы, базовые HTML-сущности раскрываются.
     */
    private List<String> transcriptLines(String transcriptHtml) {
        if (transcriptHtml == null || transcriptHtml.isBlank()) {
            return List.of();
        }
        String text = transcriptHtml
                .replaceAll("(?i)</(p|div|li|h[1-6])>", "\n")
                .replaceAll("(?i)<br\\s*/?>", "\n")
                .replaceAll("<[^>]*>", " ")
                .replace("&nbsp;", " ")
                .replace("&lt;", "<")
                .replace("&gt;", ">")
                .replace("&quot;", "\"")
                .replace("&#39;", "'")
                .replace("&amp;", "&");
        return Arrays.stream(text.split("\n"))
                .map(String::trim)
                .filter(line -> !line.isEmpty())
                .toList();
    }

    /**
     * Вопросы интервьюера из строк расшифровки. Формат учителя — реплики «Interviewer: …»
     * и «Student: …»: берём реплики интервьюера без префикса; среди них предпочитаем строки
     * с «?» (заставка «Hello everybody! …» — не вопрос). Без такой разметки — строки с «?»,
     * а если и их нет — все строки как есть.
     */
    private List<String> interviewQuestions(List<String> lines) {
        String prefix = "interviewer:";
        List<String> replicas = lines.stream()
                .filter(line -> line.toLowerCase().startsWith(prefix))
                .map(line -> line.substring(prefix.length()).trim())
                .filter(line -> !line.isEmpty())
                .toList();
        List<String> source = replicas.isEmpty() ? lines : replicas;
        List<String> questions = source.stream().filter(line -> line.contains("?")).toList();
        return questions.isEmpty() ? source : questions;
    }

    private String truncate(String text) {
        if (text == null) {
            return null;
        }
        String trimmed = text.strip();
        if (trimmed.length() <= MAX_LINE_LENGTH) {
            return trimmed;
        }
        return trimmed.substring(0, MAX_LINE_LENGTH) + "…";
    }
}
