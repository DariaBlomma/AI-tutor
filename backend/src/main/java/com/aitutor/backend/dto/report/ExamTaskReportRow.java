package com.aitutor.backend.dto.report;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExamTaskReportRow {
    /** Номер задания ЕГЭ (exam_mechanics.exam_task_number), например «1». */
    private String examTaskNumber;
    /** Название задания (exam_mechanics.name), например «1. Аудирование». */
    private String examTaskName;
    /** Механика задания (exam_mechanics.base_item_type), например «MATCHING». */
    private String mechanic;
    /** Максимальный балл за задание (из scoring механики). */
    private int maxScore;
    /** Средний балл за месяц по этому заданию. */
    private double averageScore;
    /** Попытки выполнения задания в рамках месяца. */
    private List<ExamAttempt> attempts;
}
