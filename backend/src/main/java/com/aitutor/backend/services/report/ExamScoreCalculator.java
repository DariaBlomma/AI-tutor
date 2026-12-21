package com.aitutor.backend.services.report;

import com.aitutor.backend.entities.ExamMechanic;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Подсчёт первичного балла за попытку экзаменационного задания по модели scoring
 * из exam_mechanics (jsonb). База сравнения — expectedAnswers (количество ожидаемых
 * пар/ответов из модели, НЕ число пунктов: для matching это 6 пар, а не 7 утверждений —
 * «лишнее» утверждение без эталона не считается). Поддерживаемые модели:
 * - deduction: ошибки = expectedAnswers - correctAnswers,
 *   score = max(floor, maxScore - perError * ошибки).
 *   Для «Аудирование 1» (maxScore=2, perError=1, floor=0, expectedAnswers=6) критерии:
 *   2 — все 6 пар верны, 1 — одна ошибка, 0 — две и более ошибок.
 * - per_correct: score = pointsPerCorrect * correctAnswers,
 *   maxScore = pointsPerCorrect * expectedAnswers.
 * Неизвестная или битая модель — с предупреждением в лог считаем по per_correct
 * (1 балл за верный ответ, база — itemsTotal).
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

    /**
     * @param correctAnswers сколько пар/ответов совпало с эталоном (финальный ответ)
     * @param itemsTotal     число пунктов задания — только запасная база сравнения,
     *                       если в модели не зашит expectedAnswers
     */
    public ExamScore calculate(ExamMechanic mechanic, int correctAnswers, int itemsTotal) {
        int safeCorrect = Math.max(0, correctAnswers);
        JsonNode scoring = parseScoring(mechanic);
        if (scoring == null) {
            return perCorrect(safeCorrect, Math.max(0, itemsTotal), 1);
        }

        int expected = scoring.path("expectedAnswers").asInt(Math.max(0, itemsTotal));
        String model = scoring.path("model").asText("");
        switch (model) {
            case MODEL_DEDUCTION -> {
                int maxScore = scoring.path("maxScore").asInt(0);
                int perError = scoring.path("perError").asInt(1);
                int floor = scoring.path("floor").asInt(0);
                int errors = Math.max(0, expected - safeCorrect);
                return new ExamScore(Math.max(floor, maxScore - perError * errors), maxScore);
            }
            case MODEL_PER_CORRECT -> {
                return perCorrect(safeCorrect, expected, scoring.path("pointsPerCorrect").asInt(1));
            }
            default -> {
                log.warn("Неизвестная модель scoring «{}» у механики {} — считаем по per_correct",
                        model, mechanic != null ? mechanic.getMechanicKey() : null);
                return perCorrect(safeCorrect, expected, 1);
            }
        }
    }

    private ExamScore perCorrect(int correctAnswers, int expectedAnswers, int pointsPerCorrect) {
        return new ExamScore(pointsPerCorrect * correctAnswers, pointsPerCorrect * expectedAnswers);
    }

    /**
     * Максимум балла механики из scoring; null — механики нет или maxScore не задан.
     * Для ручных проверок (scoring_model = manual): авто-подсчёт им не нужен, нужен только максимум.
     */
    public Integer maxScore(ExamMechanic mechanic) {
        JsonNode scoring = parseScoring(mechanic);
        if (scoring == null) {
            return null;
        }
        int maxScore = scoring.path("maxScore").asInt(0);
        return maxScore > 0 ? maxScore : null;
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
