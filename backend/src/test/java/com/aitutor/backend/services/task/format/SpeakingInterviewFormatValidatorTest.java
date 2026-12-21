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
 * Устная часть, интервью (layout=speaking_interview): пунктов нет, материал — аудио
 * в tasks.context (type=AUDIO, url/audioUrl; transcript/title необязательны).
 */
class SpeakingInterviewFormatValidatorTest {

    private static final String RULES =
            "{\"layout\":\"speaking_interview\",\"audio\":{\"required\":true}}";

    private final SpeakingInterviewFormatValidator validator =
            new SpeakingInterviewFormatValidator(JsonMapper.builder().build());

    @Test
    void audioContext_isValid() {
        assertThatCode(() -> validator.validate(mechanic(RULES),
                "{\"type\":\"AUDIO\",\"audioUrl\":\"/audio/files/abc\"}", null))
                .doesNotThrowAnyException();
    }

    @Test
    void legacyUrlKey_isValid() {
        assertThatCode(() -> validator.validate(mechanic(RULES),
                "{\"type\":\"AUDIO\",\"url\":\"https://a.mp3\"}", null))
                .doesNotThrowAnyException();
    }

    @Test
    void transcriptAndTitle_optional() {
        assertThatCode(() -> validator.validate(mechanic(RULES),
                "{\"type\":\"AUDIO\",\"audioUrl\":\"/audio/files/abc\",\"transcript\":\"<p>t</p>\",\"title\":\"T\"}",
                null))
                .doesNotThrowAnyException();
    }

    @Test
    void noContext_isRejected() {
        assertThatThrownBy(() -> validator.validate(mechanic(RULES), null, null))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("tasks.context");
    }

    @Test
    void audioMissing_isRejected() {
        assertThatThrownBy(() -> validator.validate(mechanic(RULES), "{\"type\":\"AUDIO\"}", null))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("speaking_interview");
    }

    @Test
    void textContext_isRejected() {
        assertThatThrownBy(() -> validator.validate(mechanic(RULES),
                "{\"type\":\"TEXT\",\"text\":\"материал\"}", null))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("speaking_interview");
    }

    @Test
    void itemsPresent_isRejected() {
        assertThatThrownBy(() -> validator.validate(mechanic(RULES),
                "{\"type\":\"AUDIO\",\"audioUrl\":\"/audio/files/abc\"}",
                List.of(TaskItemRequest.builder().prompt("вопрос").build())))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("без пунктов");
    }

    @Test
    void audioNotRequired_skipsAudioCheck() {
        assertThatCode(() -> validator.validate(mechanic("{\"layout\":\"speaking_interview\",\"audio\":{\"required\":false}}"), null, null))
                .doesNotThrowAnyException();
    }

    private static ExamMechanic mechanic(String formatRules) {
        return ExamMechanic.builder()
                .mechanicKey("EGE_SPEAKING_INTERVIEW")
                .formatRules(formatRules)
                .build();
    }
}
