import type { ExecutionVariant } from '@/task/types';
import type { ExamMonthReport, MonthReport } from '@/reports/types/models';

/** Тоновка результата выполнения по проценту (цветовая градация). */
export type ResultTone = 'low' | 'belowAverage' | 'average' | 'good' | 'perfect';

/** Props виджета сводки по выполненным заданиям (вкладка «Завершено»). */
export interface ReportsCompletedTasksProps {
    /** Для учителя — выбранный ученик. Ученику не нужен. */
    studentId?: number | null;
    completedAtFrom?: string | null;
    completedAtTo?: string | null;
    /** true — экзаменационные задания (таблица ЕГЭ), false — обычные. */
    exam: boolean;
    /** Фильтр по варианту выполнения; null — любые варианты. */
    variantFilter: ExecutionVariant | null;
}

/** Props презентационной таблицы выполненных заданий (обычные задания). */
export interface ReportsCompletedTableProps {
    months: MonthReport[];
    /** Клик по конкретной дате (попытке) → drill-down на детальный отчёт. */
    onDateClick: (workId: number) => void;
}

/** Props презентационной таблицы экзаменационных заданий (вкладка «Экзамен»). */
export interface ReportsExamTableProps {
    months: ExamMonthReport[];
    /** Клик по конкретной дате (попытке) → drill-down на детальный отчёт. */
    onDateClick: (workId: number) => void;
}
