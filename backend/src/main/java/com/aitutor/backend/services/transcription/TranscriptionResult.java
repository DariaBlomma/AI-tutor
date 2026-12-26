package com.aitutor.backend.services.transcription;

/**
 * Готовый результат расшифровки одного файла: текст (абзацы через пустую строку)
 * и чем он получен — провайдер и модель последней попытки.
 */
public record TranscriptionResult(String text, String provider, String model) {
}
