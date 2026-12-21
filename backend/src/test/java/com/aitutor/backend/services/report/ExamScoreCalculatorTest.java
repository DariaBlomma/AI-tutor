package com.aitutor.backend.services.report;

import com.aitutor.backend.entities.ExamMechanic;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Критерии первичного балла по модели scoring из exam_mechanics.
 * База сравнения — expectedAnswers (пары/ответы), а не число пунктов.
 * Для «Аудирование 1» (deduction: maxScore=2, perError=1, floor=0, expectedAnswers=6):
 * 2 — все 6 пар верны, 1 — одна ошибка, 0 — две и более ошибок.
 */
class ExamScoreCalculatorTest {

    private static final String DEDUCTION_SCORING =
            "{\"model\":\"deduction\",\"maxScore\":2,\"perError\":1,\"floor\":0,\"expectedAnswers\":6}";
    private static final String PER_CORRECT_SCORING =
            "{\"model\":\"per_correct\",\"pointsPerCorrect\":1,\"expectedAnswers\":5}";

    private final ExamScoreCalculator calculator =
            new ExamScoreCalculator(JsonMapper.builder().build());

    @Test
    void deduction_allPairsCorrect_returnsMaxScore() {
        ExamScoreCalculator.ExamScore score = calculator.calculate(mechanic(DEDUCTION_SCORING), 6, 7);
        assertThat(score.score()).isEqualTo(2);
        assertThat(score.maxScore()).isEqualTo(2);
    }

    @Test
    void deduction_oneError_returnsOnePoint() {
        ExamScoreCalculator.ExamScore score = calculator.calculate(mechanic(DEDUCTION_SCORING), 5, 7);
        assertThat(score.score()).isEqualTo(1);
        assertThat(score.maxScore()).isEqualTo(2);
    }

    @Test
    void deduction_twoErrors_returnsZero() {
        ExamScoreCalculator.ExamScore score = calculator.calculate(mechanic(DEDUCTION_SCORING), 4, 7);
        assertThat(score.score()).isEqualTo(0);
        assertThat(score.maxScore()).isEqualTo(2);
    }

    @Test
    void deduction_threeErrors_staysAtFloor() {
        ExamScoreCalculator.ExamScore score = calculator.calculate(mechanic(DEDUCTION_SCORING), 3, 7);
        assertThat(score.score()).isEqualTo(0);
        assertThat(score.maxScore()).isEqualTo(2);
    }

    @Test
    void perCorrect_onePointPerAnswer() {
        ExamScoreCalculator.ExamScore score = calculator.calculate(mechanic(PER_CORRECT_SCORING), 3, 5);
        assertThat(score.score()).isEqualTo(3);
        assertThat(score.maxScore()).isEqualTo(5);
    }

    @Test
    void missingExpectedAnswers_fallsBackToItemsTotal() {
        ExamScoreCalculator.ExamScore score = calculator.calculate(
                mechanic("{\"model\":\"per_correct\",\"pointsPerCorrect\":1}"), 2, 4);
        assertThat(score.score()).isEqualTo(2);
        assertThat(score.maxScore()).isEqualTo(4);
    }

    @Test
    void unknownModel_fallsBackToPerCorrect() {
        ExamScoreCalculator.ExamScore score = calculator.calculate(
                mechanic("{\"model\":\"future_model\",\"expectedAnswers\":4}"), 2, 4);
        assertThat(score.score()).isEqualTo(2);
        assertThat(score.maxScore()).isEqualTo(4);
    }

    @Test
    void brokenJson_fallsBackToPerCorrect() {
        ExamScoreCalculator.ExamScore score = calculator.calculate(mechanic("not-a-json"), 2, 4);
        assertThat(score.score()).isEqualTo(2);
        assertThat(score.maxScore()).isEqualTo(4);
    }

    @Test
    void nullScoring_fallsBackToPerCorrect() {
        ExamScoreCalculator.ExamScore score = calculator.calculate(mechanic(null), 1, 3);
        assertThat(score.score()).isEqualTo(1);
        assertThat(score.maxScore()).isEqualTo(3);
    }

    // ---------- maxScore (ручные проверки устных работ) ----------

    @Test
    void maxScore_manualModel() {
        assertThat(calculator.maxScore(mechanic("{\"model\":\"manual\",\"maxScore\":4}"))).isEqualTo(4);
    }

    @Test
    void maxScore_missing_returnsNull() {
        assertThat(calculator.maxScore(mechanic("{\"model\":\"per_correct\",\"pointsPerCorrect\":1}")))
                .isNull();
    }

    @Test
    void maxScore_zero_returnsNull() {
        assertThat(calculator.maxScore(mechanic("{\"model\":\"manual\",\"maxScore\":0}"))).isNull();
    }

    @Test
    void maxScore_nullScoring_returnsNull() {
        assertThat(calculator.maxScore(mechanic(null))).isNull();
    }

    @Test
    void maxScore_brokenJson_returnsNull() {
        assertThat(calculator.maxScore(mechanic("not-a-json"))).isNull();
    }

    private static ExamMechanic mechanic(String scoring) {
        return ExamMechanic.builder()
                .mechanicKey("EGE_LISTENING_MATCHING")
                .scoring(scoring)
                .build();
    }
}
