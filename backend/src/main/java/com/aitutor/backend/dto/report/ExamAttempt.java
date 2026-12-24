package com.aitutor.backend.dto.report;

import com.aitutor.backend.enums.ExecutionVariant;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExamAttempt {
    /** ID работы для drill-down на страницу детального отчёта. */
    private Long workId;
    /** Дата/время завершения попытки. */
    private Instant completedAt;
    /** Первичный балл за попытку (по модели scoring механики). */
    private int score;
    /** Максимальный балл за задание. */
    private int maxScore;
    /** Вариант выполнения этой попытки (маркер контрольной в таблице отчётов). */
    private ExecutionVariant executionVariant;
}
