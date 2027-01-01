// DTO сводного отчёта по ВЫПОЛНЕННЫМ заданиям — зеркалит
// com.aitutor.backend.dto.report.{CompletedReportsResponse, MonthReport, TaskReportRow, TaskAttempt}.

import { ExecutionVariant, TaskMechanic } from "@/task/types";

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
    /** Механика задания */
    mechanic: TaskMechanic;
    /** Типы заданий (grammar types). */
    grammarTypes: string[];
    /** Темы; может быть пустым. */
    topics: string[];
    /** Уровни CEFR (A1, A2, ...). */
    levels: string[];
    /** Источник задания (миграция 044): код фиксированного или имя «своего» варианта. */
    source?: string | null;
    /** Ссылка на источник: только у «своего» варианта. */
    sourceUrl?: string | null;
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
    /** Вариант выполнения этой попытки (маркер контрольной в таблице). */
    executionVariant?: ExecutionVariant | null;
}

/** Query-параметры эндпоинтов выполненных заданий (общие для ученика и учителя). */
export interface CompletedReportsQuery {
    completedAtFrom?: string | null;
    completedAtTo?: string | null;
    /** Вариант выполнения (тренировка/контрольная); не задан — любые варианты. */
    executionVariant?: ExecutionVariant | null;
}
