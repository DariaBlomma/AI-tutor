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
 * Устная часть, монолог (layout=speaking_monologue): пунктов нет, материал — rich-описание
 * в tasks.context.description и картинки imageUrls (ЕГЭ — ровно 2, format_rules.images).
 */
class SpeakingMonologueFormatValidatorTest {

    private static final String EGE_RULES =
            "{\"layout\":\"speaking_monologue\",\"images\":{\"required\":true,\"count\":2}}";
    private static final String OGE_RULES =
            "{\"layout\":\"speaking_monologue\",\"images\":{\"required\":false}}";
    private static final String IMG_1 = "/image/files/11111111-1111-1111-1111-111111111111";
    private static final String IMG_2 = "/image/files/22222222-2222-2222-2222-222222222222";

    private final SpeakingMonologueFormatValidator validator =
            new SpeakingMonologueFormatValidator(JsonMapper.builder().build());

    @Test
    void egeDescriptionAndTwoImages_isValid() {
        assertThatCode(() -> validator.validate(mechanic(EGE_RULES),
                "{\"type\":\"SPEAKING\",\"description\":\"<p>описание</p>\",\"imageUrls\":[\"" + IMG_1 + "\",\"" + IMG_2 + "\"]}",
                null))
                .doesNotThrowAnyException();
    }

    @Test
    void ogeDescriptionWithoutImages_isValid() {
        assertThatCode(() -> validator.validate(mechanic(OGE_RULES),
                "{\"type\":\"SPEAKING\",\"description\":\"<p>описание</p>\"}", null))
                .doesNotThrowAnyException();
    }

    @Test
    void noDescription_isRejected() {
        assertThatThrownBy(() -> validator.validate(mechanic(OGE_RULES),
                "{\"type\":\"SPEAKING\"}", null))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("description");
    }

    @Test
    void egeImagesMissing_isRejected() {
        assertThatThrownBy(() -> validator.validate(mechanic(EGE_RULES),
                "{\"type\":\"SPEAKING\",\"description\":\"<p>описание</p>\"}", null))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("imageUrls");
    }

    @Test
    void egeWrongImageCount_isRejected() {
        assertThatThrownBy(() -> validator.validate(mechanic(EGE_RULES),
                "{\"type\":\"SPEAKING\",\"description\":\"<p>описание</p>\",\"imageUrls\":[\"" + IMG_1 + "\"]}",
                null))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("ровно 2");
    }

    @Test
    void externalImageUrl_isRejected() {
        assertThatThrownBy(() -> validator.validate(mechanic(EGE_RULES),
                "{\"type\":\"SPEAKING\",\"description\":\"<p>описание</p>\",\"imageUrls\":[\"https://example.com/a.png\"]}",
                null))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("загруженные файлы");
    }

    @Test
    void itemsPresent_isRejected() {
        assertThatThrownBy(() -> validator.validate(mechanic(OGE_RULES),
                "{\"type\":\"SPEAKING\",\"description\":\"<p>описание</p>\"}",
                List.of(TaskItemRequest.builder().prompt("пункт").build())))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("без пунктов");
    }

    private static ExamMechanic mechanic(String formatRules) {
        return ExamMechanic.builder()
                .mechanicKey("EGE_SPEAKING_MONOLOGUE")
                .formatRules(formatRules)
                .build();
    }
}
