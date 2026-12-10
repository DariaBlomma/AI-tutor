package com.aitutor.backend.services.report;

import com.aitutor.backend.entities.ExamMechanic;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Подсчёт первичного балла за попытку экзаменационного задания по модели scoring
 * из exam_mechanics (jsonb). Поддерживаемые модели:
 * - deduction: score = max(floor, maxScore - perError * errors), errors = totalItems - correctItems.
 *   Для «Аудирование 1» (maxScore=2, perError=1, floor=0) критерии: 2 — без ошибок,
 *   1 — одна ошибка, 0 — две и более ошибок.
 * - per_correct: score = pointsPerCorrect * correctItems, maxScore = pointsPerCorrect * totalItems.
 * Неизвестная или битая модель — с предупреждением в лог считаем по per_correct (1 балл за пункт).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class ExamScoreCalculator {

    private static final String MODEL_DEDUCTION = "deduction";
    private static final String MODEL_PER_CORRECT = "per_correct";

    private final ObjectMapper objectMapper;

    /** Результат подсчёта: первичный балл за попытку и максимальный балл за задание. */
    public record ExamScore(int score, int maxScore) {
    }

    public ExamScore calculate(ExamMechanic mechanic, int correctItems, int totalItems) {
        int safeTotal = Math.max(0, totalItems);
        int safeCorrect = Math.max(0, Math.min(correctItems, safeTotal));
        JsonNode scoring = parseScoring(mechanic);
        if (scoring == null) {
            return perCorrect(safeCorrect, safeTotal, 1);
        }

        String model = scoring.path("model").asText("");
        switch (model) {
            case MODEL_DEDUCTION -> {
                int maxScore = scoring.path("maxScore").asInt(0);
                int perError = scoring.path("perError").asInt(1);
                int floor = scoring.path("floor").asInt(0);
                int errors = safeTotal - safeCorrect;
                return new ExamScore(Math.max(floor, maxScore - perError * errors), maxScore);
            }
            case MODEL_PER_CORRECT -> {
                return perCorrect(safeCorrect, safeTotal, scoring.path("pointsPerCorrect").asInt(1));
            }
            default -> {
                log.warn("Неизвестная модель scoring «{}» у механики {} — считаем по per_correct",
                        model, mechanic != null ? mechanic.getMechanicKey() : null);
                return perCorrect(safeCorrect, safeTotal, 1);
            }
        }
    }

    private ExamScore perCorrect(int correctItems, int totalItems, int pointsPerCorrect) {
        return new ExamScore(pointsPerCorrect * correctItems, pointsPerCorrect * totalItems);
    }

    private JsonNode parseScoring(ExamMechanic mechanic) {
        if (mechanic == null || mechanic.getScoring() == null || mechanic.getScoring().isBlank()) {
            return null;
        }
        try {
            return objectMapper.readTree(mechanic.getScoring());
        } catch (Exception e) {
            log.warn("Некорректный JSON scoring у механики {}: {}", mechanic.getMechanicKey(), e.getMessage());
            return null;
        }
    }
}
