import type { ReactNode } from 'react';
import type { DatePreset, DateRange, FilterChipType } from '@/task/types/ui';
import type { StudentBrief, StudentWorkCard } from '@/student/types/models';

/** Props общего компонента фильтров-чипов списка назначений. */
export interface ReportsAssignmentFiltersProps {
    statusFilter: FilterChipType;
    onStatusChange: (status: FilterChipType) => void;
    datePreset: DatePreset;
    onDatePresetChange: (preset: DatePreset) => void;
    onDatePresetClear: () => void;
    dateRange: DateRange;
    onDateRangeChange: (range: DateRange) => void;
}

/** Props шаблона страницы списка назначений (заголовок + контент). */
export interface ReportsTasksLayoutProps {
    title: string;
    children: ReactNode;
}

/** Props презентационного списка карточек назначений. */
export interface ReportsTasksListProps {
    cards: StudentWorkCard[];
    isLoading: boolean;
    page: number;
    totalPages: number;
    totalElements: number;
    onPageChange: (page: number) => void;
}

/** Props селекта выбора ученика (только для учителя). */
export interface ReportsStudentSelectProps {
    students: StudentBrief[];
    value: number | null;
    onChange: (studentId: number | null) => void;
    isLoading?: boolean;
}
