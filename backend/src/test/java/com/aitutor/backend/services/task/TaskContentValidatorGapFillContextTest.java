package com.aitutor.backend.services.task;

import com.aitutor.backend.enums.TaskMechanic;
import com.aitutor.backend.exceptions.InvalidRequestException;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Банк слов gap fill в TaskContentValidator (tasks.context { type:TEXT, wordBank:[...] }):
 * контекст с банком и без него валиден, битый банк (пустой массив, не-строки, неизвестные
 * поля, чужой type) отклоняется. Пункты при этом проверяются отдельно (validateItem).
 */
class TaskContentValidatorGapFillContextTest {

    private final TaskContentValidator validator =
            new TaskContentValidator(JsonMapper.builder().build());

    @Test
    void withoutContext_isValid() {
        assertThatCode(() -> validator.validateContext(null, TaskMechanic.GAP_FILL, List.of()))
                .doesNotThrowAnyException();
    }

    @Test
    void contextWithWordBank_isValid() {
        assertThatCode(() -> validator.validateContext(
                "{\"type\":\"TEXT\",\"wordBank\":[\"go\",\"went\",\"gone\"]}",
                TaskMechanic.GAP_FILL, List.of()))
                .doesNotThrowAnyException();
    }

    @Test
    void contextWithoutWordBank_isValid() {
        assertThatCode(() -> validator.validateContext(
                "{\"type\":\"TEXT\"}", TaskMechanic.GAP_FILL, List.of()))
                .doesNotThrowAnyException();
    }

    @Test
    void emptyWordBank_isRejected() {
        assertThatThrownBy(() -> validator.validateContext(
                "{\"type\":\"TEXT\",\"wordBank\":[]}", TaskMechanic.GAP_FILL, List.of()))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("wordBank");
    }

    @Test
    void nonStringWordBankEntry_isRejected() {
        assertThatThrownBy(() -> validator.validateContext(
                "{\"type\":\"TEXT\",\"wordBank\":[\"go\", 3]}", TaskMechanic.GAP_FILL, List.of()))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("wordBank");
    }

    @Test
    void unknownContextField_isRejected() {
        assertThatThrownBy(() -> validator.validateContext(
                "{\"type\":\"TEXT\",\"text\":\"материал\"}", TaskMechanic.GAP_FILL, List.of()))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("неизвестное поле");
    }

    @Test
    void audioContext_isRejected() {
        assertThatThrownBy(() -> validator.validateContext(
                "{\"type\":\"AUDIO\",\"audioUrl\":\"/audio/files/abc\"}", TaskMechanic.GAP_FILL, List.of()))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("неизвестное поле");
    }
}
