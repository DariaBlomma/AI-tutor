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
 * Matching (layout=matching). Пункты — утверждения (data.text); ключ ответа — пары
 * «цифра+буква»: цифра — номер утверждения (1..items.count), буква — говорящий из
 * диапазона answer.range. Пар ровно answer.pairs; «лишние» утверждения (без пары)
 * хранятся без эталона (data.correctAnswer = NULL).
 * Специфика EGE зашита в format_rules (items.count/answer.pairs/letterOnce) и только
 * проверяется валидатором. Материал: аудио (url/audioUrl + обязательный transcript)
 * или чтение (headings) в tasks.context.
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
        JsonNode answerRules = rules.path("answer");
        int expected = rules.path("items").path("count").asInt(-1);
        int actual = items == null ? 0 : items.size();
        if (expected > 0 && actual != expected) {
            throw new InvalidRequestException("matching: ожидается " + expected + " утверждений, получено " + actual);
        }
        if (items == null) {
            return;
        }

        Set<String> allowed = rangeLabels(answerRules.path("range"));
        int pairs = answerRules.path("pairs").asInt(-1);
        boolean letterOnce = answerRules.path("letterOnce").asBoolean(false);

        Set<String> used = new HashSet<>();
        int answered = 0;
        for (TaskItemRequest item : items) {
            JsonNode data = parse(item.getData(), "matching: data");
            String answer = data.path("correctAnswer").asText(null);
            if (answer == null || answer.isBlank()) {
                continue; // «лишнее» утверждение — без пары в ключе ответа (эталона нет)
            }
            answered++;
            String label = answer.trim();
            if (!allowed.isEmpty() && !allowed.contains(label)) {
                throw new InvalidRequestException(
                        "matching: эталон '" + label + "' вне диапазона " + allowed);
            }
            if (letterOnce && !used.add(label)) {
                throw new InvalidRequestException("matching: эталон '" + label + "' повторяется (letterOnce)");
            }
        }

        if (pairs > 0) {
            // Специфика формата зашита в схему (например EGE: 7 утверждений, 6 пар) — только проверяем.
            if (answered != pairs) {
                throw new InvalidRequestException(
                        "matching: ключ ответа должен содержать ровно " + pairs + " пар, заполнено эталонов: " + answered);
            }
        } else if (answered != actual) {
            // ОГЭ Listening — правила ответа/пар сделаем позже: пока эталон обязателен у каждого пункта.
            throw new InvalidRequestException("matching: эталон (data.correctAnswer) обязателен у каждого пункта");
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
