package com.aitutor.backend.dto.report;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Строка отчёта по одному заданию (taskId) в рамках месяца: метаданные задания
 * и список попыток. Если задание решалось несколько раз за месяц — все попытки здесь.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TaskReportRow {

    /** Механика задания (первый itemType пункта задания). */
    private String mechanic;

    /** Типы заданий (grammar types) — только имена. */
    private List<String> grammarTypes;

    /** Темы — только имена; может быть пустым. */
    private List<String> topics;

    /** Уровни CEFR (например, A1, A2). */
    private List<String> levels;

    /** Источник задания (миграция 044): код фиксированного или имя «своего» варианта. */
    private String source;

    /** Ссылка на источник; только для «своего» варианта. */
    private String sourceUrl;

    /** Попытки выполнения задания в рамках месяца. */
    private List<TaskAttempt> attempts;
}
