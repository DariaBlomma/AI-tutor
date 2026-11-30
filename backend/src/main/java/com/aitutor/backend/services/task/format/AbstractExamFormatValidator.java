package com.aitutor.backend.services.task.format;

import com.aitutor.backend.exceptions.InvalidRequestException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** Общие помощники для формат-валидаторов: парсинг JSON и проверка аудио-контекста. */
public abstract class AbstractExamFormatValidator implements ExamFormatValidator {

    protected final ObjectMapper objectMapper;

    protected AbstractExamFormatValidator(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    protected JsonNode parse(String json, String field) {
        if (json == null || json.isBlank()) {
            throw new InvalidRequestException(field + " обязателен");
        }
        try {
            return objectMapper.readTree(json);
        } catch (Exception e) {
            throw new InvalidRequestException(field + ": некорректный JSON");
        }
    }

    /** Для аудирования tasks.context = { type:"AUDIO", url:"...", title?, transcript? }. */
    protected void requireAudioContext(String contextJson) {
        JsonNode ctx = parse(contextJson, "tasks.context");
        if (!ctx.isObject()) {
            throw new InvalidRequestException("tasks.context должен быть JSON-объектом");
        }
        JsonNode type = ctx.get("type");
        if (type == null || !type.isTextual() || !"AUDIO".equals(type.asText())) {
            throw new InvalidRequestException("Для аудирования tasks.context.type должен быть AUDIO");
        }
        JsonNode url = ctx.get("url");
        if (url == null || !url.isTextual() || url.asText().isBlank()) {
            throw new InvalidRequestException("tasks.context.url обязателен для type=AUDIO");
        }
        JsonNode transcript = ctx.get("transcript");
        if (transcript != null && !transcript.isTextual()) {
            throw new InvalidRequestException("tasks.context.transcript должен быть строкой");
        }
    }
}
