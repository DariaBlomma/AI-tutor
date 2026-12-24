// DTO сводного отчёта по ЭКЗАМЕНАЦИОННЫМ заданиям — зеркалит
// com.aitutor.backend.dto.report.{CompletedExamReportsResponse, ExamMonthReport, ExamTaskReportRow, ExamAttempt}.

import { ExecutionVariant, TaskMechanic } from "@/task/types";

export interface CompletedExamReportsResponse {
    /** Месяцы с данными, от новых к старым. */
    months: ExamMonthReport[];
    /** Есть ли выполненные экзаменационные задания вообще (без учёта периода). */
    anyCompletedExamWorks: boolean;
}

export interface ExamMonthReport {
    year: number;
    /** Номер месяца: 1–12. */
    month: number;
    /** Итого за месяц: сумма средних баллов по всем заданиям месяца. */
    totalScore: number;
    /** Строки заданий месяца, отсортированы по номеру задания ЕГЭ. */
    rows: ExamTaskReportRow[];
}

export interface ExamTaskReportRow {
    /** Номер задания ЕГЭ (exam_mechanics.exam_task_number), например «1». */
    examTaskNumber: string;
    /** Название задания (exam_mechanics.name), например «1. Аудирование». */
    examTaskName: string;
    /** Механика задания например «MATCHING». */
    mechanic: TaskMechanic;
    /** Максимальный балл за задание (по модели scoring). */
    maxScore: number;
    /** Средний балл за месяц по этому заданию. */
    averageScore: number;
    /** Попытки выполнения задания в рамках месяца. */
    attempts: ExamAttempt[];
}

export interface ExamAttempt {
    /** ID работы для drill-down на детальный отчёт. */
    workId: number;
    /** Дата/время завершения попытки (ISO). */
    completedAt: string;
    /** Первичный балл за попытку (по модели scoring механики). */
    score: number;
    /** Максимальный балл за задание. */
    maxScore: number;
    /** Вариант выполнения этой попытки (маркер контрольной в таблице). */
    executionVariant?: ExecutionVariant | null;
}
