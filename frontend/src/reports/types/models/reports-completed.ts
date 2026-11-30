// DTO сводного отчёта по ВЫПОЛНЕННЫМ заданиям — зеркалит
// com.aitutor.backend.dto.report.{CompletedReportsResponse, MonthReport, TaskReportRow, TaskAttempt}.

export interface CompletedReportsResponse {
    /** Месяцы с данными, от новых к старым. */
    months: MonthReport[];
}

export interface MonthReport {
    year: number;
    /** Номер месяца: 1–12. */
    month: number;
    /** Средний процент выполнения за месяц. */
    averagePercent: number;
    /** Строки заданий месяца, отсортированы по механике. */
    rows: TaskReportRow[];
}

export interface TaskReportRow {
    /** Механика задания (первый itemType пункта). */
    mechanic: string | null;
    /** Типы заданий (grammar types). */
    grammarTypes: string[];
    /** Темы; может быть пустым. */
    topics: string[];
    /** Уровни CEFR (A1, A2, ...). */
    levels: string[];
    /** Попытки выполнения задания в рамках месяца. */
    attempts: TaskAttempt[];
}

export interface TaskAttempt {
    /** ID работы для drill-down на детальный отчёт. */
    workId: number;
    /** Дата/время завершения попытки (ISO). */
    completedAt: string;
    /** Пунктов решено верно (status = SOLVED). */
    correctItems: number;
    /** Всего пунктов в задании. */
    totalItems: number;
    /** (correctItems / totalItems) * 100, округлено. */
    percent: number;
}

/** Query-параметры эндпоинтов выполненных заданий (общие для ученика и учителя). */
export interface CompletedReportsQuery {
    completedAtFrom?: string | null;
    completedAtTo?: string | null;
    /** true — экзаменационные задания (сейчас заглушка), false — обычные. */
    exam: boolean;
}
