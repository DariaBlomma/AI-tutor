package com.aitutor.backend.dto.speaking;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

/**
 * Сохранённая проверка учителем устной работы (work_reviews): расшифровка, балл,
 * ошибки и комментарий с цветной разметкой (HTML). Используется и в форме проверки,
 * и в отчёте о выполненной работе (WorkReportDetailDto.speakingReview).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkReviewDto {

    private String transcriptHtml;

    private Integer score;

    private String errorsHtml;

    private String commentHtml;

    /** Учитель, сохранивший проверку (ФИО для показа). */
    private String reviewedByName;

    private Instant updatedAt;
}
