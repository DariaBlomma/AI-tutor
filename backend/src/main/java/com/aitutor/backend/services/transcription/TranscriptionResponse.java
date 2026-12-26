package com.aitutor.backend.services.transcription;

/**
 * Ответ провайдера на один запрос: HTTP-статус и тело как есть (ошибки приходят и с пустым телом).
 */
public record TranscriptionResponse(int status, String body) {

    public boolean success() {
        return status >= 200 && status < 300;
    }
}
