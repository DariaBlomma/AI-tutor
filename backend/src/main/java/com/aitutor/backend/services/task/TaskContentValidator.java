package com.aitutor.backend.services.task;

import com.aitutor.backend.dto.task.TaskItemRequest;
import com.aitutor.backend.enums.TaskMechanic;
import com.aitutor.backend.exceptions.InvalidRequestException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Валидирует JSONB-контент (task_items.data и tasks.context) по механике задания.
 * Форматы: WORD_FORMATION, GAP_FILL, TFNS, MATCHING, SPEAKING_QUESTIONS, SPEAKING_INTERVIEW,
 * SPEAKING_MONOLOGUE, READING_ALOUD, PERSONAL_LETTER, ESSAY.
 * Экзамен-задания дополнительно проверяет формат-валидатор по layout (services/task/format).
 * Полное описание формата — в README (backend/README.md, раздел «Формат контента заданий»).
 */
@Component
@RequiredArgsConstructor
public class TaskContentValidator {

    private static final String GAP_MARK = "___";
    private static final int MAX_ANSWER_LENGTH = 200; // колонка correct_answer VARCHAR(200)

    private final ObjectMapper objectMapper;

    /**
     * Состав списка пунктов: у форматов с пунктами должен быть хотя бы один; без пунктов —
     * только механики ручной проверки без карточек (интервью/монолог/чтение/письмо/эссе —
     * материал в tasks.context). Сами пункты проверяет validateItem.
     */
    public void validateItems(TaskMechanic mechanic, java.util.List<TaskItemRequest> items) {
        boolean noItems = mechanic == TaskMechanic.SPEAKING_INTERVIEW || mechanic == TaskMechanic.SPEAKING_MONOLOGUE
                || mechanic == TaskMechanic.READING_ALOUD || mechanic == TaskMechanic.PERSONAL_LETTER
                || mechanic == TaskMechanic.ESSAY;
        if (noItems && !items.isEmpty()) {
            throw new InvalidRequestException(mechanic + ": задание без пунктов, материал — в tasks.context");
        }
        if (!noItems && items.isEmpty()) {
            throw new InvalidRequestException("Добавьте хотя бы один пункт задания");
        }
    }

    /** Проверяет tasks.context (общий материал задания) с учётом механики задания. */
    public void validateContext(String contextJson, TaskMechanic mechanic, java.util.List<TaskItemRequest> items) {
        boolean needsMaterial = mechanic == TaskMechanic.MATCHING || mechanic == TaskMechanic.TFNS;
        boolean needsAudio = mechanic == TaskMechanic.SPEAKING_INTERVIEW;
        boolean needsDescription = mechanic == TaskMechanic.SPEAKING_MONOLOGUE
                || mechanic == TaskMechanic.READING_ALOUD || mechanic == TaskMechanic.PERSONAL_LETTER;
        boolean needsEssay = mechanic == TaskMechanic.ESSAY;
        boolean optionalWordBank = mechanic == TaskMechanic.GAP_FILL;
        if (!needsMaterial && !needsAudio && !needsDescription && !needsEssay && !optionalWordBank) {
            return; // контекст нужен только для форматов с материалом (у GAP_FILL — опциональный банк слов)
        }
        if (contextJson == null || contextJson.isBlank()) {
            if (optionalWordBank) {
                return; // банк слов необязателен: без context задание собирается как раньше
            }
            throw new InvalidRequestException(needsAudio
                    ? "SPEAKING_INTERVIEW: нужен tasks.context с аудио (type=AUDIO, url или audioUrl)"
                    : needsEssay
                    ? "ESSAY: нужен tasks.context с двумя вариантами задания (type=ESSAY)"
                    : needsDescription
                    ? mechanic + ": нужен tasks.context с текстом задания (type=SPEAKING, description)"
                    : "Для TFNS/MATCHING нужен tasks.context с материалом (текст/аудио)");
        }
        JsonNode ctx = parse(contextJson, "tasks.context");
        requireObject(ctx, "tasks.context");

        // Банк слов GAP_FILL: { type:"TEXT", wordBank:[...] } — других полей не ждём.
        if (optionalWordBank) {
            checkKnownFields(ctx, "GAP_FILL context", "type", "wordBank");
            String gapType = textOrNull(ctx, "type");
            if (gapType != null && !gapType.equals("TEXT")) {
                throw new InvalidRequestException("tasks.context.type должен быть TEXT (банк слов GAP_FILL)");
            }
            if (ctx.has("wordBank")) {
                JsonNode wordBank = ctx.get("wordBank");
                if (!wordBank.isArray() || wordBank.isEmpty()) {
                    throw new InvalidRequestException("tasks.context.wordBank должен быть непустым массивом строк");
                }
                wordBank.forEach(w -> requireTextNode(w, "элемент tasks.context.wordBank"));
            }
            return;
        }

        String type = textOrNull(ctx, "type");
        if (type == null) {
            throw new InvalidRequestException("tasks.context.type обязателен: \"TEXT\", \"AUDIO\", \"SPEAKING\" или \"ESSAY\"");
        }
        // Эссе: { type:"ESSAY", tableDescription, chartDescription, imageUrls (ровно 2) }.
        if (type.equals("ESSAY")) {
            if (mechanic != TaskMechanic.ESSAY) {
                throw new InvalidRequestException("tasks.context.type ESSAY допустим только для ESSAY");
            }
            requireNonEmptyString(ctx, "tableDescription", "tasks.context.tableDescription (описание варианта «Таблица»)");
            requireNonEmptyString(ctx, "chartDescription", "tasks.context.chartDescription (описание варианта «График»)");
            JsonNode urls = ctx.get("imageUrls");
            if (urls == null || !urls.isArray() || urls.size() != 2) {
                throw new InvalidRequestException("tasks.context.imageUrls — ровно 2 картинки (таблица и график)");
            }
            urls.forEach(u -> requireTextNode(u, "элемент tasks.context.imageUrls"));
            return;
        }
        // Задание ручной проверки с текстом: { type:"SPEAKING", description (текст задания),
        // imageUrls? } — монолог (rich), чтение вслух и письмо (обычный текст).
        if (type.equals("SPEAKING")) {
            if (mechanic != TaskMechanic.SPEAKING_MONOLOGUE && mechanic != TaskMechanic.READING_ALOUD
                    && mechanic != TaskMechanic.PERSONAL_LETTER) {
                throw new InvalidRequestException("tasks.context.type SPEAKING допустим только для монолога, чтения вслух и письма");
            }
            String description = textOrNull(ctx, "description");
            if (description == null || description.isBlank()) {
                throw new InvalidRequestException("tasks.context.description (текст задания) обязателен");
            }
            if (ctx.has("imageUrls")) {
                JsonNode urls = ctx.get("imageUrls");
                if (!urls.isArray()) {
                    throw new InvalidRequestException("tasks.context.imageUrls должен быть массивом строк");
                }
                urls.forEach(u -> requireTextNode(u, "элемент tasks.context.imageUrls"));
            }
            // title — необязательная подпись материала
            optionalNonEmptyString(ctx, "title", "tasks.context.title");
            return;
        }
        switch (type) {
            case "TEXT" -> {
                if (mechanic == TaskMechanic.SPEAKING_INTERVIEW) {
                    throw new InvalidRequestException("SPEAKING_INTERVIEW: tasks.context.type должен быть AUDIO");
                }
                if (mechanic == TaskMechanic.MATCHING) {
                    // MATCHING с материалом чтения: варианты сопоставления — заголовки.
                    JsonNode headings = ctx.get("headings");
                    if (headings == null || !headings.isArray() || headings.isEmpty()) {
                        throw new InvalidRequestException("tasks.context.headings — непустой массив заголовков (для MATCHING с материалом чтения)");
                    }
                    headings.forEach(h -> requireTextNode(h, "элемент tasks.context.headings"));
                    optionalNonEmptyString(ctx, "text", "tasks.context.text");
                } else {
                    requireNonEmptyString(ctx, "text", "tasks.context.text (для type=TEXT)");
                }
            }
            case "AUDIO" -> {
                if (textOrNull(ctx, "url") == null && textOrNull(ctx, "audioUrl") == null) {
                    throw new InvalidRequestException("tasks.context.url или tasks.context.audioUrl (для type=AUDIO)");
                }
                optionalNonEmptyString(ctx, "url", "tasks.context.url");
                optionalNonEmptyString(ctx, "audioUrl", "tasks.context.audioUrl");
                optionalNonEmptyString(ctx, "transcript", "tasks.context.transcript");
            }
            default -> throw new InvalidRequestException("tasks.context.type должен быть TEXT, AUDIO, SPEAKING или ESSAY, получено: " + type);
        }
        // title — необязательная подпись материала
        optionalNonEmptyString(ctx, "title", "tasks.context.title");
    }

    /** Проверяет task_items.data и корректность prompt/correctAnswer под формат пункта. */
    public void validateItem(TaskItemRequest item, TaskMechanic mechanic) {
        switch (mechanic) {
            case WORD_FORMATION -> validateWordFormation(item, mechanic);
            case GAP_FILL -> validateGapFill(item, mechanic);
            case TFNS -> validateTfns(item, mechanic);
            case MATCHING -> validateMatching(item);
            case SPEAKING_QUESTIONS -> validateSpeakingQuestion(item);
            case SPEAKING_INTERVIEW, SPEAKING_MONOLOGUE, READING_ALOUD, PERSONAL_LETTER, ESSAY ->
                    throw new InvalidRequestException(mechanic + ": задание без пунктов, материал — в tasks.context");
        }
    }

    // ---- WORD_FORMATION -------------------------------------------------

    private void validateWordFormation(com.aitutor.backend.dto.task.TaskItemRequest item, TaskMechanic mechanic) {
        requireGapInPrompt(item, mechanic);
        requireCorrectAnswer(item, mechanic);
        JsonNode data = optionalObject(item.getData(), "data");
        if (data != null) {
            checkKnownFields(data, "WORD_FORMATION", "base", "explanation");
            requireNonEmptyString(data, "base", "data.base (слово в скобках)");
            optionalNonEmptyString(data, "explanation", "data.explanation");
        }
    }

    // ---- GAP_FILL -------------------------------------------------------

    private void validateGapFill(com.aitutor.backend.dto.task.TaskItemRequest item, TaskMechanic mechanic) {
        requireGapInPrompt(item, mechanic);
        requireCorrectAnswer(item, mechanic);
        JsonNode data = optionalObject(item.getData(), "data");
        if (data != null) {
            checkKnownFields(data, "GAP_FILL", "options", "explanation");
            if (data.has("options")) {
                JsonNode options = data.get("options");
                if (!options.isArray() || options.isEmpty()) {
                    throw new InvalidRequestException("data.options должен быть непустым массивом строк");
                }
                options.forEach(o -> requireTextNode(o, "элемент data.options"));
            }
            optionalNonEmptyString(data, "explanation", "data.explanation");
        }
    }

    // ---- TFNS -----------------------------------------------------------

    private void validateTfns(com.aitutor.backend.dto.task.TaskItemRequest item, TaskMechanic mechanic) {
        requireNonBlankPrompt(item, mechanic);
        requireCorrectAnswer(item, mechanic);
        String answer = item.getCorrectAnswer().strip().toUpperCase();
        if (!answer.equals("TRUE") && !answer.equals("FALSE") && !answer.equals("NOT STATED")) {
            throw new InvalidRequestException(
                    "TFNS: correctAnswer должен быть TRUE / FALSE / NOT STATED, получено: \"" + item.getCorrectAnswer() + "\"");
        }
        JsonNode data = optionalObject(item.getData(), "data");
        if (data != null) {
            checkKnownFields(data, "TFNS", "explanation");
            optionalNonEmptyString(data, "explanation", "data.explanation");
        }
    }

    // ---- MATCHING (data {text, correctAnswer?, explanation?}) -----------

    private void validateMatching(com.aitutor.backend.dto.task.TaskItemRequest item) {
        JsonNode data = requireObjectData(item.getData(), "MATCHING");
        checkKnownFields(data, "MATCHING", "text", "correctAnswer", "explanation");
        requireNonEmptyString(data, "text", "data.text (текст утверждения)");
        // correctAnswer — буква говорящего; NULL у «лишнего» утверждения (без пары в ключе ответа).
        optionalNonEmptyString(data, "correctAnswer", "data.correctAnswer");
        optionalNonEmptyString(data, "explanation", "data.explanation");
        // Эталон хранится только в data.correctAnswer: prompt и correctAnswer должны быть NULL.
        if (item.getPrompt() != null) {
            throw new InvalidRequestException("MATCHING: prompt не используется и должен быть NULL, текст пункта — data.text");
        }
        if (item.getCorrectAnswer() != null) {
            throw new InvalidRequestException("MATCHING: correctAnswer не используется и должен быть NULL, эталон — data.correctAnswer");
        }
    }

    // ---- SPEAKING_QUESTIONS (устный диалог-расспрос) ---------------------

    /** Вопрос — только prompt: устный ответ проверяет учитель, эталона и data нет. */
    private void validateSpeakingQuestion(com.aitutor.backend.dto.task.TaskItemRequest item) {
        if (item.getPrompt() == null || item.getPrompt().isBlank()) {
            throw new InvalidRequestException("SPEAKING_QUESTIONS: текст вопроса (prompt) обязателен");
        }
        if (item.getCorrectAnswer() != null && !item.getCorrectAnswer().isBlank()) {
            throw new InvalidRequestException("SPEAKING_QUESTIONS: у устного задания нет эталона, correctAnswer должен быть пустым");
        }
        if (item.getData() != null && !item.getData().isBlank()) {
            throw new InvalidRequestException("SPEAKING_QUESTIONS: data не используется и должен быть пустым");
        }
    }

    // ---- helpers --------------------------------------------------------

    private JsonNode parse(String json, String field) {
        try {
            return objectMapper.readTree(json);
        } catch (Exception e) {
            throw new InvalidRequestException(field + ": некорректный JSON");
        }
    }

    private JsonNode optionalObject(String json, String field) {
        if (json == null || json.isBlank()) {
            return null;
        }
        JsonNode node = parse(json, field);
        if (!node.isObject()) {
            throw new InvalidRequestException(field + " должен быть JSON-объектом");
        }
        return node;
    }

    private JsonNode requireObjectData(String json, String format) {
        if (json == null || json.isBlank()) {
            throw new InvalidRequestException(format + ": data обязателен");
        }
        return optionalObject(json, "data");
    }

    private void requireObject(JsonNode node, String field) {
        if (!node.isObject()) {
            throw new InvalidRequestException(field + " должен быть JSON-объектом");
        }
    }

    private void requireNonEmptyString(JsonNode node, String key, String description) {
        JsonNode value = node.get(key);
        if (value == null || !value.isTextual() || value.asText().isBlank()) {
            throw new InvalidRequestException(description + " — обязательная непустая строка");
        }
    }

    private void optionalNonEmptyString(JsonNode node, String key, String description) {
        JsonNode value = node.get(key);
        if (value != null && (!value.isTextual() || value.asText().isBlank())) {
            throw new InvalidRequestException(description + " — если указан, то непустая строка");
        }
    }

    private void requireTextNode(JsonNode value, String description) {
        if (!value.isTextual()) {
            throw new InvalidRequestException(description + " должен быть строкой");
        }
    }

    private void checkKnownFields(JsonNode node, String format, String... allowed) {
        java.util.Set<String> allowedSet = java.util.Set.of(allowed);
        node.properties().forEach(entry -> {
            String name = entry.getKey();
            if (!allowedSet.contains(name)) {
                throw new InvalidRequestException(
                        format + ": неизвестное поле data \"" + name + "\". Допустимо: " + String.join(", ", allowed));
            }
        });
    }

    private void requireGapInPrompt(com.aitutor.backend.dto.task.TaskItemRequest item, TaskMechanic mechanic) {
        if (item.getPrompt() == null || !item.getPrompt().contains(GAP_MARK)) {
            throw new InvalidRequestException(
                    mechanic + ": в prompt должен быть пропуск \"___\"");
        }
    }

    private void requireNonBlankPrompt(com.aitutor.backend.dto.task.TaskItemRequest item, TaskMechanic mechanic) {
        if (item.getPrompt() == null || item.getPrompt().isBlank()) {
            throw new InvalidRequestException(mechanic + ": prompt (текст утверждения) обязателен");
        }
    }

    private void requireCorrectAnswer(com.aitutor.backend.dto.task.TaskItemRequest item, TaskMechanic mechanic) {
        if (item.getCorrectAnswer() == null || item.getCorrectAnswer().isBlank()) {
            throw new InvalidRequestException(mechanic + ": correctAnswer обязателен");
        }
        if (item.getCorrectAnswer().length() > MAX_ANSWER_LENGTH) {
            throw new InvalidRequestException("correctAnswer длиннее " + MAX_ANSWER_LENGTH + " символов");
        }
    }

    private String textOrNull(JsonNode node, String key) {
        JsonNode value = node.get(key);
        return (value != null && value.isTextual()) ? value.asText() : null;
    }
}
