package com.aitutor.backend.services.transcription;

/**
 * Провайдер не смог расшифровать запись. Сообщение пригодно для показа учителю и хранения
 * в audio_transcriptions.error_message: без ключей, адресов и тел ответа провайдера.
 */
public class TranscriptionException extends RuntimeException {

    public TranscriptionException(String message) {
        super(message);
    }

    public TranscriptionException(String message, Throwable cause) {
        super(message, cause);
    }
}
