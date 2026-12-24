import type { ReactNode } from 'react';
import type { DatePreset, DateRange, FilterChipType, UITaskStatus } from '@/task/utils';
import type { ExecutionVariant } from '@/task/types';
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
    /** Режим вкладки «Завершено»: false — обычные задания, true — экзамен. */
    examMode: boolean;
    onExamModeChange: (exam: boolean) => void;
    /** Фильтр по варианту выполнения; null — любые варианты. */
    variantFilter: ExecutionVariant | null;
    onVariantFilterChange: (variant: ExecutionVariant | null) => void;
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
    /** Контекст учителя: id выбранного ученика (клик ведёт в учительский отчёт); null — студентский флоу. */
    studentId?: number | null;
}

/** Props селекта выбора ученика (только для учителя). */
export interface ReportsStudentSelectProps {
    students: StudentBrief[];
    value: number | null;
    onChange: (studentId: number | null) => void;
    isLoading?: boolean;
}

/** Props карточки назначения. */
export interface ReportsAssignmentItemProps {
    card: StudentWorkCard;
    /** Если задан — рендерит прогресс-бар под мета-информацией. */
    showProgress?: ReactNode;
    /** Контекст учителя: id выбранного ученика (клик ведёт в учительский отчёт); null — студентский флоу. */
    studentId?: number | null;
}

/** Props бейджа статуса назначения. */
export interface ReportsStatusBadgeProps {
    type: UITaskStatus;
    children?: ReactNode;
}

/** Props прогресс-бара выполнения. */
export interface ReportsProgressBarProps {
    completed: number;
    total: number;
}

/** Props блока дат карточки назначения. */
export interface ReportsAssignmentDateProps {
    /** Основная дата (дедлайн). */
    deadline: string;
    /** UI-статус задачи. */
    statusType: UITaskStatus;
    /** Дата выполнения (опционально). */
    completedAt?: string;
    /** Дата создания (опционально). */
    assignedAt?: string;
    /** Статус работы. */
    workStatus: string;
}
