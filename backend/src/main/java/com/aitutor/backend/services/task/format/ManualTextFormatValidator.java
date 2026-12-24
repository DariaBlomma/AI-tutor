package com.aitutor.backend.services.task.format;

import com.aitutor.backend.dto.task.TaskItemRequest;
import com.aitutor.backend.entities.ExamMechanic;
import com.aitutor.backend.exceptions.InvalidRequestException;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.List;

/**
 * Задание ручной проверки с текстом задания (layout=manual_text): чтение вслух и личное
 * письмо. Материал — tasks.context { type:"SPEAKING", description } (обычный текст из textarea,
 * не rich). Пунктов нет: ученик выполняет задание вне сайта и сдаёт на проверку учителю.
 * Картинок у формата нет (imageUrls не ожидается) — сверка с format_rules не нужна.
 */
@Component
public class ManualTextFormatValidator extends AbstractExamFormatValidator {

    public ManualTextFormatValidator(ObjectMapper objectMapper) {
        super(objectMapper);
    }

    @Override
    public String layout() {
        return "manual_text";
    }

    @Override
    public void validate(ExamMechanic mechanic, String contextJson, List<TaskItemRequest> items) {
        if (items != null && !items.isEmpty()) {
            throw new InvalidRequestException("manual_text: задание без пунктов, текст задания — в tasks.context");
        }
        JsonNode ctx = parse(contextJson, "tasks.context");
        String description = ctx.path("description").asText(null);
        if (description == null || description.isBlank()) {
            throw new InvalidRequestException(
                    "manual_text: нужен tasks.context с текстом задания (type=SPEAKING, description)");
        }
    }
}
