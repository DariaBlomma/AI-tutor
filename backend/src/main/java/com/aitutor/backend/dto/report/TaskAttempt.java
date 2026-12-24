package com.aitutor.backend.dto.report;

import com.aitutor.backend.enums.ExecutionVariant;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

/**
 * Одна попытка выполнения задания (одна student_work) в строке отчёта.
 * correctItems — число пунктов в статусе SOLVED (решено верно), totalItems — всего пунктов.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TaskAttempt {

    /** ID работы для drill-down на страницу детального отчёта. */
    private Long workId;

    /** Дата/время завершения попытки. */
    private Instant completedAt;

    /** Количество пунктов, решённых верно (status = SOLVED). */
    private int correctItems;

    /** Общее количество пунктов в задании. */
    private int totalItems;

    /** (correctItems / totalItems) * 100, округлено до целого. */
    private int percent;

    /** Вариант выполнения этой попытки (маркер контрольной в таблице отчётов). */
    private ExecutionVariant executionVariant;
}
