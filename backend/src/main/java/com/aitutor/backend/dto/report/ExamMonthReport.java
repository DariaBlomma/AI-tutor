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
public class ExamMonthReport {
    private int year;
    /** Номер месяца: 1–12. */
    private int month;
    /** Итого за месяц: сумма средних баллов по всем заданиям месяца. */
    private double totalScore;
    /** Строки заданий месяца, отсортированы по номеру задания ЕГЭ. */
    private List<ExamTaskReportRow> rows;
}
