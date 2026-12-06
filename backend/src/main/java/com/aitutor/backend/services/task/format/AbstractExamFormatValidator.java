package com.aitutor.backend.services.task.format;

import com.aitutor.backend.exceptions.InvalidRequestException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** Общие помощники для формат-валидаторов: парсинг JSON. */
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
}
