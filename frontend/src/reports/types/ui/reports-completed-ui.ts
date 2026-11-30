import type { MonthReport } from '@/reports/types/models';

/** Тоновка результата выполнения по проценту (цветовая градация). */
export type ResultTone = 'low' | 'belowAverage' | 'average' | 'good' | 'perfect';

/** Props виджета сводки по выполненным заданиям (вкладка «Завершено»). */
export interface ReportsCompletedTasksProps {
    /** Для учителя — выбранный ученик. Ученику не нужен. */
    studentId?: number | null;
    completedAtFrom?: string | null;
    completedAtTo?: string | null;
    /** true — экзаменационные задания (заглушка), false — обычные. */
    exam: boolean;
}

/** Props презентационной таблицы выполненных заданий. */
export interface ReportsCompletedTableProps {
    months: MonthReport[];
    /** Клик по конкретной дате (попытке) → drill-down на детальный отчёт. */
    onDateClick: (workId: number) => void;
}
