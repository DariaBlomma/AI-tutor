package com.aitutor.backend.services.transcription;

import java.nio.file.Path;

/**
 * Один запрос к провайдеру: файл записи и параметры вызова.
 *
 * @param withSegments true — просить тайминги сегментов (verbose_json): они нужны только чтобы
 *                     разбить текст на абзацы по паузам; false — провайдер их не отдаёт
 */
public record TranscriptionRequest(Path file, String mimeType, String fileName, String model,
                                   boolean withSegments) {
}
