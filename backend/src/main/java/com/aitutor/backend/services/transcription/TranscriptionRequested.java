package com.aitutor.backend.services.transcription;

/**
 * В транзакции появилась задача расшифровки, готовая к запуску (создана при сдаче или сброшена
 * ручным повтором). Публикуется внутри транзакции, обрабатывается после её commit — исполнитель
 * никогда не увидит незакоммиченную задачу.
 */
public record TranscriptionRequested(Long jobId) {
}
