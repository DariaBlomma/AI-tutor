package com.aitutor.backend.dto.speaking;

import com.aitutor.backend.enums.TranscriptionStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Автоматическая расшифровка записи ученика (audio_transcriptions): статус и текст — черновик
 * для поля «Расшифровка ответа» учителю. В отчётах не показывается: ученику достаётся только
 * версия учителя (work_reviews.transcript_html).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AudioTranscriptionDto {

    private TranscriptionStatus status;

    /** Распознанный текст, абзацы через пустую строку; заполнен только в READY. */
    private String text;

    /** Короткая причина сбоя; заполняется только в FAILED. */
    private String errorMessage;
}
