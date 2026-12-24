package com.aitutor.backend.services.task.format;

import com.aitutor.backend.dto.task.TaskItemRequest;
import com.aitutor.backend.entities.ExamMechanic;
import com.aitutor.backend.exceptions.InvalidRequestException;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Задание ручной проверки с текстом (layout=manual_text): чтение вслух и личное письмо.
 * Материал — tasks.context { type:SPEAKING, description — обычный текст }, пунктов нет.
 */
class ManualTextFormatValidatorTest {

    private final ManualTextFormatValidator validator =
            new ManualTextFormatValidator(JsonMapper.builder().build());

    @Test
    void descriptionIsPresent_isValid() {
        assertThatCode(() -> validator.validate(mechanic(),
                "{\"type\":\"SPEAKING\",\"description\":\"Imagine that you are preparing a project...\"}",
                null))
                .doesNotThrowAnyException();
    }

    @Test
    void emptyDescription_isRejected() {
        assertThatThrownBy(() -> validator.validate(mechanic(), "{\"type\":\"SPEAKING\"}", null))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("description");
    }

    @Test
    void noContext_isRejected() {
        assertThatThrownBy(() -> validator.validate(mechanic(), null, null))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("tasks.context");
    }

    @Test
    void itemsPresent_isRejected() {
        assertThatThrownBy(() -> validator.validate(mechanic(),
                "{\"type\":\"SPEAKING\",\"description\":\"текст\"}",
                List.of(TaskItemRequest.builder().prompt("пункт").build())))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("без пунктов");
    }

    private static ExamMechanic mechanic() {
        return ExamMechanic.builder()
                .mechanicKey("EGE_READING_ALOUD")
                .formatRules("{\"layout\":\"manual_text\"}")
                .build();
    }
}
