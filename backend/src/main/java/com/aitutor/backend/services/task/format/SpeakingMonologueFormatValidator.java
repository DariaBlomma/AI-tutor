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
 * Устная часть, монолог (layout=speaking_monologue): материал — rich-описание задания
 * (tasks.context.description, HTML) и картинки tasks.context.imageUrls; пунктов нет. Ученик
 * записывает монолог вне сайта и сдаёт на проверку учителю. Картинки: format_rules.images —
 * required (по умолчанию false) и count (ровно столько, сколько требует механика, например 2
 * у ЕГЭ); серверные URL обязательно из /image/files/{publicId} (загруженные файлы).
 */
@Component
public class SpeakingMonologueFormatValidator extends AbstractExamFormatValidator {

    public SpeakingMonologueFormatValidator(ObjectMapper objectMapper) {
        super(objectMapper);
    }

    @Override
    public String layout() {
        return "speaking_monologue";
    }

    @Override
    public void validate(ExamMechanic mechanic, String contextJson, List<TaskItemRequest> items) {
        if (items != null && !items.isEmpty()) {
            throw new InvalidRequestException("speaking_monologue: задание без пунктов, материал — описание в tasks.context");
        }
        JsonNode rules = parse(mechanic.getFormatRules(), "format_rules");
        JsonNode images = rules.path("images");
        boolean required = images.path("required").asBoolean(false);
        int count = images.path("count").asInt(0);

        JsonNode ctx = parse(contextJson, "tasks.context");
        String description = ctx.path("description").asText(null);
        if (description == null || description.isBlank()) {
            throw new InvalidRequestException(
                    "speaking_monologue: нужен tasks.context с описанием задания (description)");
        }

        JsonNode urls = ctx.get("imageUrls");
        int size = urls != null && urls.isArray() ? urls.size() : 0;
        if (required && size == 0) {
            throw new InvalidRequestException("speaking_monologue: нужны картинки задания (tasks.context.imageUrls)");
        }
        if (size > 0) {
            for (JsonNode url : urls) {
                if (!url.isTextual() || !ImageFileUrls.isServerImageUrl(url.asText())) {
                    throw new InvalidRequestException(
                            "speaking_monologue: картинки — загруженные файлы (tasks.context.imageUrls = ["
                                    + ImageFileUrls.URL_PREFIX + "{publicId}, ...])");
                }
            }
            if (count > 0 && size != count) {
                throw new InvalidRequestException(
                        "speaking_monologue: картинок должно быть ровно " + count + ", сейчас " + size);
            }
        }
    }
}
