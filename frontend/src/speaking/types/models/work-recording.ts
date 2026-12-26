// Зеркалит DTO бэкенда записи устного ответа и его расшифровки (пакет com.aitutor.backend.dto.speaking).

/** Зеркалит com.aitutor.backend.enums.TranscriptionStatus — статус автоматической расшифровки записи. */
export enum TranscriptionStatus {
    PENDING = 'PENDING',
    IN_PROGRESS = 'IN_PROGRESS',
    READY = 'READY',
    FAILED = 'FAILED',
}

/** Запись устного ответа ученика (audio_files с entity_type = 'student_work'), пока не удалена очисткой. */
export interface WorkRecordingDto {
    /** Канонический URL /audio/files/{publicId}; домен и токен достраивает toAudioStreamUrl. */
    audioUrl: string;
    /** Длительность записи в секундах (прислана браузером при сдаче). */
    durationSeconds: number | null;
    /** Когда запись сдана на проверку (ISO-8601). */
    submittedAt: string;
}

/** Автоматическая расшифровка записи (audio_transcriptions) — черновик для поля «Расшифровка ответа». */
export interface AudioTranscriptionDto {
    status: TranscriptionStatus;
    /** Распознанный текст, абзацы через пустую строку; заполнен только в READY. */
    text: string | null;
    /** Короткая причина сбоя; заполняется только в FAILED. */
    errorMessage: string | null;
}
