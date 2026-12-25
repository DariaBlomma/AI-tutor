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
 * Grammar / Word formation / TFNS (layout=per_item). N пунктов, у каждого свой ответ.
 * Проверяем количество пунктов (format_rules.items.count) и формат ответа:
 * type=enum — из набора values (например TFNS TRUE / FALSE / NOT STATED), иначе — непустой те��ст.
 * Аудио-контекст не требуется (материал — текст).
 */
@Component
public class PerItemFormatValidator extends AbstractExamFormatValidator {

    public PerItemFormatValidator(ObjectMapper objectMapper) {
        super(objectMapper);
    }

    @Override
    public String layout() {
        return "per_item";
    }

    @Override
    public void validate(ExamMechanic mechanic, String contextJson, List<TaskItemRequest> items) {
        JsonNode rules = parse(mechanic.getFormatRules(), "format_rules");
        int expected = rules.path("items").path("count").asInt(-1);
        int actual = items == null ? 0 : items.size();
        if (expected > 0 && actual != expected) {
            throw new InvalidRequestException("per_item: ожидается " + expected + " пунктов, получено " + actual);
        }

        String answerType = rules.path("answer").path("type").asText("text");
        Set<String> allowed = new HashSet<>();
        if ("enum".equals(answerType)) {
            rules.path("answer").path("values").forEach(node -> allowed.add(node.asText()));
        }

        if (items != null) {
            for (TaskItemRequest item : items) {
                String answer = item.getCorrectAnswer();
                if (answer == null || answer.isBlank()) {
                    throw new InvalidRequestException("per_item: correctAnswer обязателен у каждого пункта");
                }
                if (!allowed.isEmpty() && !allowed.contains(answer.trim())) {
                    throw new InvalidRequestException("per_item: ответ '" + answer + "' вне допустимых значений " + allowed);
                }
            }
        }
    }
}
