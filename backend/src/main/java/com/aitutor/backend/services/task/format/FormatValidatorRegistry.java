package com.aitutor.backend.services.task.format;

import com.aitutor.backend.dto.task.TaskItemRequest;
import com.aitutor.backend.entities.ExamMechanic;
import com.aitutor.backend.exceptions.InvalidRequestException;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Реестр формат-валидаторов по layout из format_rules. */
@Component
public class FormatValidatorRegistry {

    private final Map<String, ExamFormatValidator> byLayout;
    private final ObjectMapper objectMapper;

    public FormatValidatorRegistry(List<ExamFormatValidator> validators, ObjectMapper objectMapper) {
        this.byLayout = validators.stream()
                .collect(Collectors.toMap(ExamFormatValidator::layout, Function.identity()));
        this.objectMapper = objectMapper;
    }

    public ExamFormatValidator byLayout(String layout) {
        ExamFormatValidator validator = byLayout.get(layout);
        if (validator == null) {
            throw new InvalidRequestException("Неподдерживаемый layout формата: " + layout);
        }
        return validator;
    }

    /** Удобный вход: читает layout из format_rules механики и делегирует нужному валидатору. */
    public void validate(ExamMechanic mechanic, String contextJson, List<TaskItemRequest> items) {
        byLayout(layoutOf(mechanic.getFormatRules())).validate(mechanic, contextJson, items);
    }

    private String layoutOf(String formatRulesJson) {
        if (formatRulesJson == null || formatRulesJson.isBlank()) {
            throw new InvalidRequestException("format_rules механики пуст");
        }
        try {
            JsonNode node = objectMapper.readTree(formatRulesJson);
            JsonNode layout = node.get("layout");
            if (layout == null || !layout.isTextual() || layout.asText().isBlank()) {
                throw new InvalidRequestException("format_rules.layout обязателен");
            }
            return layout.asText();
        } catch (InvalidRequestException e) {
            throw e;
        } catch (Exception e) {
            throw new InvalidRequestException("format_rules: некорректный JSON");
        }
    }
}
