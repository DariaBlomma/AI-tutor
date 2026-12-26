package com.aitutor.backend.services.transcription;

import com.aitutor.backend.configs.AppConfig;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * Расшифровка записи через Cloud.ru Foundation Models (формат OpenAI /audio/transcriptions,
 * модель из TRANSCRIPTION_MODEL). Ответ разбирается толерантно: JSON с text и, если провайдер
 * их отдаёт, segments с таймингами; абзацы — по паузам. Хранится только итоговый текст.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class CloudRuTranscriptionClient implements TranscriptionClient {

    /** Имя провайдера для audio_transcriptions.provider. */
    static final String PROVIDER = "cloud-ru";

    private final TranscriptionHttpCall httpCall;
    private final AppConfig appConfig;
    private final ObjectMapper objectMapper;

    @Override
    public TranscriptionResult transcribe(Path audio, String mimeType, String fileName) {
        String model = appConfig.getTranscription().getModel();
        Instant startedAt = Instant.now();

        // Тайминги сегментов нужны только для абзацев. Провайдер, который их не отдаёт (400 на
        // verbose_json), получает повтор без response_format — текст важнее разбивки.
        TranscriptionResponse response = httpCall.send(
                new TranscriptionRequest(audio, mimeType, fileName, model, true));
        if (response.status() == HttpStatus.BAD_REQUEST.value()) {
            response = httpCall.send(new TranscriptionRequest(audio, mimeType, fileName, model, false));
        }
        if (!response.success()) {
            throw new TranscriptionException(messageFor(response.status()));
        }

        String text = paragraphs(response.body());
        log.info("Расшифровка получена: file={}, model={}, textLength={}, ms={}",
                audio.getFileName(), model, text.length(), Duration.between(startedAt, Instant.now()).toMillis());
        return new TranscriptionResult(text, PROVIDER, model);
    }

    // ---------- разбор ответа ----------

    /**
     * Текст с абзацами из тела ответа. Поддерживаются три вида: JSON с segments (абзацы по паузам),
     * JSON только с text и простой текст.
     */
    String paragraphs(String body) {
        if (body == null) {
            return "";
        }
        JsonNode root;
        try {
            root = objectMapper.readTree(body);
        } catch (JacksonException e) {
            return TranscriptionParagraphs.normalize(body);
        }
        if (root == null || !root.isObject()) {
            return TranscriptionParagraphs.normalize(body);
        }
        JsonNode segments = root.get("segments");
        if (segments != null && segments.isArray() && !segments.isEmpty()) {
            List<TimedText> fragments = new ArrayList<>();
            for (JsonNode segment : segments) {
                fragments.add(new TimedText(segment.path("start").asDouble(0.0),
                        segment.path("end").asDouble(0.0), segment.path("text").asText("")));
            }
            return TranscriptionParagraphs.build(fragments, TranscriptionParagraphs.PARAGRAPH_GAP_SECONDS);
        }
        return TranscriptionParagraphs.normalize(root.path("text").asText(""));
    }

    /** Причина сбоя по HTTP-статусу: тело ошибки у провайдера бывает пустым. */
    static String messageFor(int status) {
        return switch (status) {
            case 401, 403 -> "Провайдер расшифровки отклонил ключ доступа (HTTP " + status + ")";
            case 404 -> "Провайдер расшифровки не нашёл адрес или модель (HTTP 404)";
            case 413 -> "Запись слишком большая для провайдера расшифровки (HTTP 413)";
            case 429 -> "Провайдер расшифровки перегружен (HTTP 429)";
            default -> status >= 500
                    ? "Провайдер расшифровки недоступен (HTTP " + status + ")"
                    : "Провайдер расшифровки отклонил запрос (HTTP " + status + ")";
        };
    }
}
