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
 * Эссе ЕГЭ (layout=essay): два варианта задания (таблица/график) в tasks.context с ровно 2
 * загруженными картинками, пунктов нет.
 */
class EssayFormatValidatorTest {

    private static final String IMG_TABLE = "/image/files/11111111-1111-1111-1111-111111111111";
    private static final String IMG_CHART = "/image/files/22222222-2222-2222-2222-222222222222";
    private static final String VALID_CONTEXT =
            "{\"type\":\"ESSAY\",\"tableDescription\":\"<p>таблица</p>\","
                    + "\"chartDescription\":\"<p>график</p>\",\"imageUrls\":[\"" + IMG_TABLE + "\",\"" + IMG_CHART + "\"]}";

    private final EssayFormatValidator validator =
            new EssayFormatValidator(JsonMapper.builder().build());

    @Test
    void twoVariantsWithTwoImages_isValid() {
        assertThatCode(() -> validator.validate(mechanic(), VALID_CONTEXT, null))
                .doesNotThrowAnyException();
    }

    @Test
    void missingTableDescription_isRejected() {
        assertThatThrownBy(() -> validator.validate(mechanic(),
                "{\"type\":\"ESSAY\",\"chartDescription\":\"<p>график</p>\",\"imageUrls\":[\"" + IMG_TABLE + "\",\"" + IMG_CHART + "\"]}",
                null))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("tableDescription");
    }

    @Test
    void missingChartDescription_isRejected() {
        assertThatThrownBy(() -> validator.validate(mechanic(),
                "{\"type\":\"ESSAY\",\"tableDescription\":\"<p>таблица</p>\",\"imageUrls\":[\"" + IMG_TABLE + "\",\"" + IMG_CHART + "\"]}",
                null))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("chartDescription");
    }

    @Test
    void oneImage_isRejected() {
        assertThatThrownBy(() -> validator.validate(mechanic(),
                "{\"type\":\"ESSAY\",\"tableDescription\":\"т\",\"chartDescription\":\"г\",\"imageUrls\":[\"" + IMG_TABLE + "\"]}",
                null))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("ровно 2");
    }

    @Test
    void externalImageUrl_isRejected() {
        assertThatThrownBy(() -> validator.validate(mechanic(),
                "{\"type\":\"ESSAY\",\"tableDescription\":\"т\",\"chartDescription\":\"г\","
                        + "\"imageUrls\":[\"https://example.com/a.png\",\"" + IMG_CHART + "\"]}",
                null))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("загруженные файлы");
    }

    @Test
    void itemsPresent_isRejected() {
        assertThatThrownBy(() -> validator.validate(mechanic(), VALID_CONTEXT,
                List.of(TaskItemRequest.builder().prompt("пункт").build())))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("без пунктов");
    }

    private static ExamMechanic mechanic() {
        return ExamMechanic.builder()
                .mechanicKey("EGE_ESSAY")
                .formatRules("{\"layout\":\"essay\",\"images\":{\"required\":true,\"count\":2}}")
                .build();
    }
}
