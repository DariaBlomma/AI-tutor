package com.aitutor.backend.services.transcription;

/**
 * Фрагмент распознанного текста с таймингом: начало и конец в секундах от старта записи.
 * Тайминги используются только чтобы разбить текст на абзацы по паузам, не хранятся.
 */
public record TimedText(double start, double end, String text) {
}
