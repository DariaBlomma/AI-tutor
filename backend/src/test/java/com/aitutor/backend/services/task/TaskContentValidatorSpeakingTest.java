package com.aitutor.backend.services.task;

import com.aitutor.backend.dto.task.TaskItemRequest;
import com.aitutor.backend.enums.TaskMechanic;
import com.aitutor.backend.exceptions.InvalidRequestException;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Прямые проверки устных механик в TaskContentValidator (путь без экзамен-механики — защита
 * от API-вызова в обход каталога): состав пунктов (validateItems), валидация вопроса (validateItem)
 * и требование аудио у «Интервью» (validateContext).
 */
class TaskContentValidatorSpeakingTest {

    private final TaskContentValidator validator =
            new TaskContentValidator(JsonMapper.builder().build());

    // ---------- validateItems ----------

    @Test
    void emptyItems_interview_isAllowed() {
        assertThatCode(() -> validator.validateItems(TaskMechanic.SPEAKING_INTERVIEW, List.of()))
                .doesNotThrowAnyException();
    }

    @Test
    void nonEmptyItems_interview_isRejected() {
        assertThatThrownBy(() -> validator.validateItems(TaskMechanic.SPEAKING_INTERVIEW,
                List.of(TaskItemRequest.builder().prompt("вопрос").build())))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("без пунктов");
    }

    @Test
    void emptyItems_otherMechanics_isRejected() {
        for (TaskMechanic mechanic : List.of(TaskMechanic.WORD_FORMATION, TaskMechanic.GAP_FILL,
                TaskMechanic.TFNS, TaskMechanic.MATCHING, TaskMechanic.SPEAKING_QUESTIONS)) {
            assertThatThrownBy(() -> validator.validateItems(mechanic, List.of()))
                    .isInstanceOf(InvalidRequestException.class)
                    .hasMessageContaining("хотя бы один пункт");
        }
    }

    // ---------- validateItem: SPEAKING_QUESTIONS ----------

    @Test
    void speakingQuestion_promptOnly_isValid() {
        assertThatCode(() -> validator.validateItem(TaskItemRequest.builder().prompt("Вопрос 1?").build(),
                TaskMechanic.SPEAKING_QUESTIONS))
                .doesNotThrowAnyException();
    }

    @Test
    void speakingQuestion_emptyPrompt_isRejected() {
        assertThatThrownBy(() -> validator.validateItem(TaskItemRequest.builder().prompt("  ").build(),
                TaskMechanic.SPEAKING_QUESTIONS))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("prompt");
    }

    @Test
    void speakingQuestion_correctAnswer_isRejected() {
        assertThatThrownBy(() -> validator.validateItem(
                TaskItemRequest.builder().prompt("Вопрос?").correctAnswer("эталон").build(),
                TaskMechanic.SPEAKING_QUESTIONS))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("correctAnswer");
    }

    @Test
    void speakingQuestion_data_isRejected() {
        assertThatThrownBy(() -> validator.validateItem(
                TaskItemRequest.builder().prompt("Вопрос?").data("{}").build(),
                TaskMechanic.SPEAKING_QUESTIONS))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("data");
    }

    @Test
    void speakingInterview_anyItem_isRejected() {
        assertThatThrownBy(() -> validator.validateItem(
                TaskItemRequest.builder().prompt("вопрос").build(),
                TaskMechanic.SPEAKING_INTERVIEW))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("без пунктов");
    }

    // ---------- validateContext ----------

    @Test
    void interview_withoutContext_isRejected() {
        assertThatThrownBy(() -> validator.validateContext(null, TaskMechanic.SPEAKING_INTERVIEW, List.of()))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("SPEAKING_INTERVIEW");
    }

    @Test
    void interview_audioContext_isValid() {
        assertThatCode(() -> validator.validateContext(
                "{\"type\":\"AUDIO\",\"audioUrl\":\"/audio/files/abc\"}",
                TaskMechanic.SPEAKING_INTERVIEW, List.of()))
                .doesNotThrowAnyException();
    }

    @Test
    void interview_audioWithoutUrl_isRejected() {
        assertThatThrownBy(() -> validator.validateContext(
                "{\"type\":\"AUDIO\"}", TaskMechanic.SPEAKING_INTERVIEW, List.of()))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("audioUrl");
    }

    @Test
    void interview_textContext_isRejected() {
        assertThatThrownBy(() -> validator.validateContext(
                "{\"type\":\"TEXT\",\"text\":\"материал\"}", TaskMechanic.SPEAKING_INTERVIEW, List.of()))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("AUDIO");
    }

    @Test
    void speakingQuestions_contextIgnored_inDirectPath() {
        // У «Диалог-расспроса» материала нет; формат-валидатор не пускает context,
        // а прямой путь — просто не требует его.
        assertThatCode(() -> validator.validateContext(
                "{\"type\":\"AUDIO\",\"audioUrl\":\"/audio/files/abc\"}",
                TaskMechanic.SPEAKING_QUESTIONS, List.of()))
                .doesNotThrowAnyException();
    }
}
