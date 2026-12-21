package com.aitutor.backend.services.task.format;

import com.aitutor.backend.dto.task.TaskItemRequest;
import com.aitutor.backend.entities.ExamMechanic;
import com.aitutor.backend.exceptions.InvalidRequestException;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.List;

/**
 * Устная часть, диалог-расспрос (layout=speaking_questions): N вопросов без эталона — текст
 * вопроса в prompt, correctAnswer и data не используются. Ответ ученик записывает устно вне сайта
 * и сдаёт на проверку учителю, поэтому общего материала (tasks.context) нет.
 * Число вопросов — format_rules.items.count.
 */
@Component
public class SpeakingQuestionsFormatValidator extends AbstractExamFormatValidator {

    public SpeakingQuestionsFormatValidator(ObjectMapper objectMapper) {
        super(objectMapper);
    }

    @Override
    public String layout() {
        return "speaking_questions";
    }

    @Override
    public void validate(ExamMechanic mechanic, String contextJson, List<TaskItemRequest> items) {
        if (contextJson != null && !contextJson.isBlank()) {
            throw new InvalidRequestException("speaking_questions: tasks.context не используется, вопросы — в пунктах задания");
        }
        JsonNode rules = parse(mechanic.getFormatRules(), "format_rules");
        int expected = rules.path("items").path("count").asInt(-1);
        int actual = items == null ? 0 : items.size();
        if (expected > 0 && actual != expected) {
            throw new InvalidRequestException("speaking_questions: ожидается " + expected + " вопросов, получено " + actual);
        }
        if (items == null) {
            return;
        }
        for (TaskItemRequest item : items) {
            if (item.getPrompt() == null || item.getPrompt().isBlank()) {
                throw new InvalidRequestException("speaking_questions: текст вопроса (prompt) обязателен у каждого пункта");
            }
            if (item.getCorrectAnswer() != null && !item.getCorrectAnswer().isBlank()) {
                throw new InvalidRequestException("speaking_questions: у устного задания нет эталона, correctAnswer должен быть пустым");
            }
            if (item.getData() != null && !item.getData().isBlank()) {
                throw new InvalidRequestException("speaking_questions: data не используется и должен быть пустым");
            }
        }
    }
}
