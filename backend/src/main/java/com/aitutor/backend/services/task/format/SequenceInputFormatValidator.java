package com.aitutor.backend.services.task.format;

import com.aitutor.backend.dto.task.TaskItemRequest;
import com.aitutor.backend.entities.ExamMechanic;
import com.aitutor.backend.exceptions.InvalidRequestException;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * OGE Listening #1 (layout=sequence_input). Ответ — единая строка из N цифр (например "2314"),
 * каждая цифра — один из допустимых вариантов (format_rules.answer.values). Ровно один пункт.
 */
@Component
public class SequenceInputFormatValidator extends AbstractExamFormatValidator {

    public SequenceInputFormatValidator(ObjectMapper objectMapper) {
        super(objectMapper);
    }

    @Override
    public String layout() {
        return "sequence_input";
    }

    @Override
    public void validate(ExamMechanic mechanic, String contextJson, List<TaskItemRequest> items) {
        requireAudioContext(contextJson);

        JsonNode rules = parse(mechanic.getFormatRules(), "format_rules");
        int length = rules.path("answer").path("length").asInt(4);
        Set<Integer> allowed = new HashSet<>();
        JsonNode values = rules.path("answer").path("values");
        if (values.isArray()) {
            values.forEach(node -> allowed.add(node.asInt()));
        }
        if (allowed.isEmpty()) {
            allowed.add(1);
            allowed.add(2);
            allowed.add(3);
        }

        if (items == null || items.size() != 1) {
            throw new InvalidRequestException("sequence_input: ожидается ровно один пункт с ответом-последовательностью");
        }
        String answer = items.get(0).getCorrectAnswer();
        if (answer == null || answer.isBlank()) {
            throw new InvalidRequestException("sequence_input: correctAnswer обязателен");
        }
        if (answer.length() != length) {
            throw new InvalidRequestException("sequence_input: ответ должен содержать " + length + " цифр, получено " + answer.length());
        }
        for (int i = 0; i < answer.length(); i++) {
            char c = answer.charAt(i);
            if (c < '0' || c > '9') {
                throw new InvalidRequestException("sequence_input: ответ должен содержать только цифры");
            }
            int value = c - '0';
            if (!allowed.contains(value)) {
                throw new InvalidRequestException("sequence_input: цифра " + value + " вне допустимых значений " + allowed);
            }
        }
    }
}
