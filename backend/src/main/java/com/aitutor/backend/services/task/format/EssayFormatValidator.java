package com.aitutor.backend.services.task.format;

import com.aitutor.backend.dto.task.TaskItemRequest;
import com.aitutor.backend.entities.ExamMechanic;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.helpers.ImageFileUrls;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.List;

/**
 * Эссе ЕГЭ (layout=essay, временный формат): два варианта задания — таблица и график.
 * tasks.context { type:"ESSAY", tableDescription, chartDescription, imageUrls (ровно 2:
 * [0] — таблица, [1] — график) }. Пунктов нет: ученик пишет эссе вне сайта и сдаёт на
 * проверку учителю. Картинки — загруженные файлы (/image/files/{publicId}), ровно 2.
 */
@Component
public class EssayFormatValidator extends AbstractExamFormatValidator {

    private static final int IMAGES_COUNT = 2;

    public EssayFormatValidator(ObjectMapper objectMapper) {
        super(objectMapper);
    }

    @Override
    public String layout() {
        return "essay";
    }

    @Override
    public void validate(ExamMechanic mechanic, String contextJson, List<TaskItemRequest> items) {
        if (items != null && !items.isEmpty()) {
            throw new InvalidRequestException("essay: задание без пунктов, варианты — в tasks.context");
        }
        JsonNode ctx = parse(contextJson, "tasks.context");
        String tableDescription = ctx.path("tableDescription").asText(null);
        if (tableDescription == null || tableDescription.isBlank()) {
            throw new InvalidRequestException(
                    "essay: нужен tasks.context.tableDescription (описание варианта «Таблица»)");
        }
        String chartDescription = ctx.path("chartDescription").asText(null);
        if (chartDescription == null || chartDescription.isBlank()) {
            throw new InvalidRequestException(
                    "essay: нужен tasks.context.chartDescription (описание варианта «График»)");
        }
        JsonNode urls = ctx.get("imageUrls");
        if (urls == null || !urls.isArray() || urls.size() != IMAGES_COUNT) {
            throw new InvalidRequestException(
                    "essay: tasks.context.imageUrls — ровно " + IMAGES_COUNT + " картинки (таблица и график)");
        }
        for (JsonNode url : urls) {
            if (!url.isTextual() || !ImageFileUrls.isServerImageUrl(url.asText())) {
                throw new InvalidRequestException(
                        "essay: картинки — загруженные файлы (tasks.context.imageUrls = ["
                                + ImageFileUrls.URL_PREFIX + "{publicId}, ...])");
            }
        }
    }
}
