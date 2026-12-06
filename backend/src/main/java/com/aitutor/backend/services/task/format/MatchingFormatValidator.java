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
 * Matching (layout=matching). Пункты — утверждения/вопросы (data.text),
 * ответ на каждый пункт — вариант из format_rules.answer.values (data.correctAnswer).
 * Материал: аудио (url/audioUrl + transcript?) или чтение (headings) в tasks.context.
 */
@Component
public class MatchingFormatValidator extends AbstractExamFormatValidator {

    public MatchingFormatValidator(ObjectMapper objectMapper) {
        super(objectMapper);
    }

    @Override
    public String layout() {
        return "matching";
    }

    @Override
    public void validate(ExamMechanic mechanic, String contextJson, List<TaskItemRequest> items) {
        requireMatchingContext(contextJson);

        JsonNode rules = parse(mechanic.getFormatRules(), "format_rules");
        int expected = rules.path("items").path("count").asInt(-1);
        int actual = items == null ? 0 : items.size();
        if (expected > 0 && actual != expected) {
            throw new InvalidRequestException("matching: ожидается " + expected + " пунктов, получено " + actual);
        }

        Set<String> allowed = new HashSet<>();
        rules.path("answer").path("values").forEach(node -> allowed.add(node.asText()));

        if (items != null) {
            for (TaskItemRequest item : items) {
                JsonNode data = parse(item.getData(), "matching: data");
                String answer = data.path("correctAnswer").asText(null);
                if (answer == null || answer.isBlank()) {
                    throw new InvalidRequestException("matching: data.correctAnswer обязателен у каждого пункта");
                }
                if (!allowed.isEmpty() && !allowed.contains(answer.trim())) {
                    throw new InvalidRequestException(
                            "matching: ответ '" + answer.trim() + "' вне допустимых значений " + allowed);
                }
            }
        }
    }

    /** Материал matching: аудио (url/audioUrl + transcript?) или чтение (headings). */
    private void requireMatchingContext(String contextJson) {
        JsonNode ctx = parse(contextJson, "tasks.context");
        if (!ctx.isObject()) {
            throw new InvalidRequestException("tasks.context должен быть JSON-объектом");
        }
        JsonNode type = ctx.get("type");
        if (type == null || !type.isTextual()) {
            throw new InvalidRequestException("tasks.context.type обязателен: \"TEXT\" или \"AUDIO\"");
        }
        switch (type.asText()) {
            case "AUDIO" -> {
                boolean hasUrl = (ctx.get("url") != null && !ctx.get("url").asText().isBlank())
                        || (ctx.get("audioUrl") != null && !ctx.get("audioUrl").asText().isBlank());
                if (!hasUrl) {
                    throw new InvalidRequestException(
                            "matching: tasks.context.url или tasks.context.audioUrl обязателен для type=AUDIO");
                }
                JsonNode transcript = ctx.get("transcript");
                if (transcript != null && (!transcript.isTextual() || transcript.asText().isBlank())) {
                    throw new InvalidRequestException("matching: tasks.context.transcript — непустая строка");
                }
            }
            case "TEXT" -> {
                JsonNode headings = ctx.get("headings");
                if (headings == null || !headings.isArray() || headings.isEmpty()) {
                    throw new InvalidRequestException(
                            "matching: tasks.context.headings — непустой массив заголовков для type=TEXT");
                }
                for (JsonNode heading : headings) {
                    if (!heading.isTextual() || heading.asText().isBlank()) {
                        throw new InvalidRequestException(
                                "matching: каждый заголовок в tasks.context.headings — непустая строка");
                    }
                }
            }
            default -> throw new InvalidRequestException(
                    "tasks.context.type должен быть TEXT или AUDIO, получено: " + type.asText());
        }
    }
}
