package com.aitutor.backend.services.task.format;

import com.aitutor.backend.dto.task.TaskItemRequest;
import com.aitutor.backend.entities.ExamMechanic;

import java.util.List;

/**
 * Валидатор формата экзамен-задания по mechanics.format_rules.
 * Реализации выбираются по значению "layout" из format_rules (pairs_input / sequence_input / per_item).
 */
public interface ExamFormatValidator {

    /** Значение layout в format_rules, которое обслуживает валидатор. */
    String layout();

    /**
     * Полная структурная проверка контента задания под формат механики.
     * contextJson — tasks.context (JSONB-строка), items — пункты задания.
     * Невалидно -> InvalidRequestException (400).
     */
    void validate(ExamMechanic mechanic, String contextJson, List<TaskItemRequest> items);
}
