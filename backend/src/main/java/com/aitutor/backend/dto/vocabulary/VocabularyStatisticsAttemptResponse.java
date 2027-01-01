package com.aitutor.backend.dto.vocabulary;

import com.aitutor.backend.enums.VocabularyAttemptStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

/** Строка тренировки в истории ученика: попытка завершена (completed_at не null), иначе не показывается. */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VocabularyStatisticsAttemptResponse {

    private Long id;

    private VocabularyAttemptStatus status;

    /** Момент завершения тренировки. */
    private Instant completedAt;

    private int totalWords;

    /** null — «Произношение» до проверки учителя (итог ещё не подведён). */
    private Integer correctWords;

    /** null — там же. */
    private Integer accuracyPercent;
}
