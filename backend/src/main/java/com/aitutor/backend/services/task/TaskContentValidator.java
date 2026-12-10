package com.aitutor.backend.services.task;

import com.aitutor.backend.dto.task.TaskItemRequest;
import com.aitutor.backend.enums.TaskMechanics;
import com.aitutor.backend.exceptions.InvalidRequestException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Валидирует JSONB-контент (task_items.data и tasks.context) по механике задания.
 * Форматы: WORD_FORMATION, GAP_FILL, TFNS, MATCHING.
 * Полное описание формата — в README (backend/README.md, раздел «Формат контента заданий»).
 */
@Component
@RequiredArgsConstructor
public class TaskContentValidator {

    private static final String GAP_MARK = "___";
    private static final int MAX_ANSWER_LENGTH = 200; // колонка correct_answer VARCHAR(200)

    private final ObjectMapper objectMapper;

    /** Проверяет tasks.context (общий материал задания) с учётом механики задания. */
    public void validateContext(String contextJson, TaskMechanics mechanics, java.util.List<TaskItemRequest> items) {
        boolean needsMaterial = mechanics == TaskMechanics.MATCHING || mechanics == TaskMechanics.TFNS;
        if (!needsMaterial) {
            return; // контекст нужен только для форматов с материалом
        }
        if (contextJson == null || contextJson.isBlank()) {
            throw new InvalidRequestException("Для TFNS/MATCHING нужен tasks.context с материалом (текст/аудио)");
        }
        JsonNode ctx = parse(contextJson, "tasks.context");
        requireObject(ctx, "tasks.context");

        String type = textOrNull(ctx, "type");
        if (type == null) {
            throw new InvalidRequestException("tasks.context.type обязателен: \"TEXT\" или \"AUDIO\"");
        }
        switch (type) {
            case "TEXT" -> {
                if (mechanics == TaskMechanics.MATCHING) {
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
            default -> throw new InvalidRequestException("tasks.context.type должен быть TEXT или AUDIO, получено: " + type);
        }
        // title — необязательная подпись материала
        optionalNonEmptyString(ctx, "title", "tasks.context.title");
    }

    /** Проверяет task_items.data и корректность prompt/correctAnswer под формат пункта. */
    public void validateItem(TaskItemRequest item, TaskMechanics mechanics) {
        switch (mechanics) {
            case WORD_FORMATION -> validateWordFormation(item, mechanics);
            case GAP_FILL -> validateGapFill(item, mechanics);
            case TFNS -> validateTfns(item, mechanics);
            case MATCHING -> validateMatching(item);
        }
    }

    // ---- WORD_FORMATION -------------------------------------------------

    private void validateWordFormation(com.aitutor.backend.dto.task.TaskItemRequest item, TaskMechanics mechanics) {
        requireGapInPrompt(item, mechanics);
        requireCorrectAnswer(item, mechanics);
        JsonNode data = optionalObject(item.getData(), "data");
        if (data != null) {
            checkKnownFields(data, "WORD_FORMATION", "base", "explanation");
            requireNonEmptyString(data, "base", "data.base (слово в скобках)");
            optionalNonEmptyString(data, "explanation", "data.explanation");
        }
    }

    // ---- GAP_FILL -------------------------------------------------------

    private void validateGapFill(com.aitutor.backend.dto.task.TaskItemRequest item, TaskMechanics mechanics) {
        requireGapInPrompt(item, mechanics);
        requireCorrectAnswer(item, mechanics);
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

    private void validateTfns(com.aitutor.backend.dto.task.TaskItemRequest item, TaskMechanics mechanics) {
        requireNonBlankPrompt(item, mechanics);
        requireCorrectAnswer(item, mechanics);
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

    private void requireGapInPrompt(com.aitutor.backend.dto.task.TaskItemRequest item, TaskMechanics mechanics) {
        if (item.getPrompt() == null || !item.getPrompt().contains(GAP_MARK)) {
            throw new InvalidRequestException(
                    mechanics + ": в prompt должен быть пропуск \"___\"");
        }
    }

    private void requireNonBlankPrompt(com.aitutor.backend.dto.task.TaskItemRequest item, TaskMechanics mechanics) {
        if (item.getPrompt() == null || item.getPrompt().isBlank()) {
            throw new InvalidRequestException(mechanics + ": prompt (текст утверждения) обязателен");
        }
    }

    private void requireCorrectAnswer(com.aitutor.backend.dto.task.TaskItemRequest item, TaskMechanics mechanics) {
        if (item.getCorrectAnswer() == null || item.getCorrectAnswer().isBlank()) {
            throw new InvalidRequestException(mechanics + ": correctAnswer обязателен");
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
