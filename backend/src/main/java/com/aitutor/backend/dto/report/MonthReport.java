package com.aitutor.backend.dto.report;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Один месяц в сводном отчёте по выполненным заданиям.
 * averagePercent — среднее арифметическое percent всех строк месяца, округлённое до целого.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MonthReport {

    private int year;

    /** Номер месяца: 1–12. */
    private int month;

    /** Средний процент выполнения за месяц (среднее по строкам). */
    private int averagePercent;

    /** Строки заданий месяца, отсортированы по алфавиту по механике. */
    private List<TaskReportRow> rows;
}
