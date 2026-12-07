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
 * Matching (layout=matching). Пункты — утверждения/абзацы (data.text),
 * ответ на каждый пункт — вариант из диапазона format_rules.answer.range (data.correctAnswer);
 * ответ ученика — единая строка пар «цифра+буква» (1A 2B …), где цифра — позиция пункта.
 * Материал: аудио (url/audioUrl + обязательный transcript) или чтение (headings) в tasks.context.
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

        Set<String> allowed = rangeLabels(rules.path("answer").path("range"));

        if (items != null) {
            for (TaskItemRequest item : items) {
                JsonNode data = parse(item.getData(), "matching: data");
                String answer = data.path("correctAnswer").asText(null);
                if (answer == null || answer.isBlank()) {
                    throw new InvalidRequestException("matching: data.correctAnswer обязателен у каждого пункта");
                }
                if (!allowed.isEmpty() && !allowed.contains(answer.trim())) {
                    throw new InvalidRequestException(
                            "matching: ответ '" + answer.trim() + "' вне диапазона " + allowed);
                }
            }
        }
    }

    /** Метки вариантов из answer.range [начало, конец] (буквы A–F или цифры 1–8); пустой range -> без проверки. */
    private Set<String> rangeLabels(JsonNode range) {
        Set<String> labels = new HashSet<>();
        if (!range.isArray() || range.size() != 2) {
            return labels;
        }
        String start = range.get(0).asText();
        String end = range.get(1).asText();
        if (start.length() != 1 || end.length() != 1 || start.charAt(0) > end.charAt(0)) {
            throw new InvalidRequestException("matching: answer.range — диапазон из двух одиночных меток, например [\"A\",\"F\"]");
        }
        for (char c = start.charAt(0); c <= end.charAt(0); c++) {
            labels.add(String.valueOf(c));
        }
        return labels;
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
                if (transcript == null || !transcript.isTextual() || transcript.asText().isBlank()) {
                    throw new InvalidRequestException("matching: tasks.context.transcript обязателен для type=AUDIO");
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
