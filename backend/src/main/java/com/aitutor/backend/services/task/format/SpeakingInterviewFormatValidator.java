package com.aitutor.backend.services.task.format;

import com.aitutor.backend.dto.task.TaskItemRequest;
import com.aitutor.backend.entities.ExamMechanic;
import com.aitutor.backend.exceptions.InvalidRequestException;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.List;

/**
 * Устная часть, интервью (layout=speaking_interview): материал — аудио в tasks.context
 * (type=AUDIO, url/audioUrl; transcript и title необязательны), пунктов нет. Ответ ученик
 * записывает устно вне сайта и сдаёт на проверку учителю. Аудио обязательно, если в format_rules
 * явно не разрешено иначе (audio.required, по умолчанию true).
 */
@Component
public class SpeakingInterviewFormatValidator extends AbstractExamFormatValidator {

    public SpeakingInterviewFormatValidator(ObjectMapper objectMapper) {
        super(objectMapper);
    }

    @Override
    public String layout() {
        return "speaking_interview";
    }

    @Override
    public void validate(ExamMechanic mechanic, String contextJson, List<TaskItemRequest> items) {
        if (items != null && !items.isEmpty()) {
            throw new InvalidRequestException("speaking_interview: задание без пунктов, материал — аудио в tasks.context");
        }
        JsonNode rules = parse(mechanic.getFormatRules(), "format_rules");
        if (!rules.path("audio").path("required").asBoolean(true)) {
            return;
        }
        JsonNode ctx = parse(contextJson, "tasks.context");
        boolean hasAudio = ctx.isObject()
                && "AUDIO".equals(ctx.path("type").asText(null))
                && (nonBlank(ctx.get("url")) || nonBlank(ctx.get("audioUrl")));
        if (!hasAudio) {
            throw new InvalidRequestException(
                    "speaking_interview: нужен tasks.context с аудио (type=AUDIO, url или audioUrl)");
        }
    }

    private static boolean nonBlank(JsonNode value) {
        return value != null && !value.asText().isBlank();
    }
}
