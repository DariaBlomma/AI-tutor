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
 * EGE Listening #1 (layout=pairs_input). Ответ — единая строка из N пар «буква + цифра»
 * (например "A3 B1 C5 D7 E2 F4"): ровно один пункт, буквы уникальны (A..), цифры уникальны.
 */
@Component
public class PairsInputFormatValidator extends AbstractExamFormatValidator {

    public PairsInputFormatValidator(ObjectMapper objectMapper) {
        super(objectMapper);
    }

    @Override
    public String layout() {
        return "pairs_input";
    }

    @Override
    public void validate(ExamMechanic mechanic, String contextJson, List<TaskItemRequest> items) {
        requireAudioContext(contextJson);

        JsonNode rules = parse(mechanic.getFormatRules(), "format_rules");
        int pairs = rules.path("answer").path("pairs").asInt(6);
        int statements = rules.path("statements").asInt(7);

        // Кол-во утверждений (вариантов сопоставления) — строго по format_rules.statements (для EGE #1 = 7).
        JsonNode ctx = parse(contextJson, "tasks.context");
        JsonNode statementsNode = ctx.get("statements");
        if (statementsNode == null || !statementsNode.isArray() || statementsNode.size() != statements) {
            throw new InvalidRequestException(
                    "pairs_input: в tasks.context.statements должно быть ровно " + statements + " утверждений");
        }
        for (JsonNode statement : statementsNode) {
            if (!statement.isTextual() || statement.asText().isBlank()) {
                throw new InvalidRequestException(
                        "pairs_input: каждое утверждение в tasks.context.statements должно быть непустой строкой");
            }
        }

        if (items == null || items.size() != 1) {
            throw new InvalidRequestException("pairs_input: ожидается ровно один пункт с ответом-последовательностью пар");
        }
        String answer = items.get(0).getCorrectAnswer();
        if (answer == null || answer.isBlank()) {
            throw new InvalidRequestException("pairs_input: correctAnswer обязателен");
        }

        String[] tokens = answer.trim().split("\\s+");
        if (tokens.length != pairs) {
            throw new InvalidRequestException("pairs_input: ответ должен содержать " + pairs + " пар, получено " + tokens.length);
        }

        Set<Character> letters = new HashSet<>();
        Set<Integer> digits = new HashSet<>();
        char maxLetter = (char) ('A' + pairs - 1);
        for (String token : tokens) {
            if (token.length() != 2) {
                throw new InvalidRequestException("pairs_input: пара '" + token + "' должна быть из 2 символов");
            }
            char letter = token.charAt(0);
            char digitChar = token.charAt(1);
            if (letter < 'A' || letter > maxLetter) {
                throw new InvalidRequestException("pairs_input: буква '" + letter + "' вне диапазона A–" + maxLetter);
            }
            if (!Character.isDigit(digitChar)) {
                throw new InvalidRequestException("pairs_input: в паре '" + token + "' после буквы должна быть цифра");
            }
            int digit = digitChar - '0';
            if (digit < 1 || digit > statements) {
                throw new InvalidRequestException("pairs_input: цифра " + digit + " вне диапазона 1–" + statements);
            }
            if (!letters.add(letter)) {
                throw new InvalidRequestException("pairs_input: буква '" + letter + "' повторяется");
            }
            if (!digits.add(digit)) {
                throw new InvalidRequestException("pairs_input: цифра '" + digit + "' повторяется");
            }
        }
    }
}
