package com.aitutor.backend.enums;

/**
 * Состояние автоматической расшифровки записи ученика (audio_transcriptions.status).
 * Фронт зеркалит enum; подписи интерфейса — Record&lt;TranscriptionStatus, string&gt; рядом с типом.
 */
public enum TranscriptionStatus {
    /** Задача создана, ждёт исполнителя (в том числе повтор по таймауту). */
    PENDING,
    /** Исполнитель отправил файл провайдеру и ждёт ответ. */
    IN_PROGRESS,
    /** Текст готов. */
    READY,
    /** Попытки исчерпаны; повтор — вручную (кнопка учителя). */
    FAILED
}
