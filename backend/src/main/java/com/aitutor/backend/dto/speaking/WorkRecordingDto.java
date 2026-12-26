package com.aitutor.backend.dto.speaking;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

/**
 * Запись устного ответа ученика, прикреплённая к работе (audio_files с entity_type = 'student_work').
 * Показывается учителю в форме проверки и обоим — в отчёте, пока запись не удалена ежемесячной очисткой.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkRecordingDto {

    /** Канонический URL /audio/files/{publicId} — фронт достраивает домен и токен (toAudioStreamUrl). */
    private String audioUrl;

    /** Длительность записи в секундах (прислана браузером при сдаче). */
    private Integer durationSeconds;

    /** Когда запись сдана на проверку. */
    private Instant submittedAt;
}
