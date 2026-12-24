import { useCallback, useState } from 'react';
import { useTaskFilters } from '@/task/hooks/useTaskFilters';
import { useStudentHomeworkData } from '@/student/hooks/useStudentHomeworkData';
import { useMappedHomework } from '@/student/hooks/useMappedHomework';
import type { ExecutionVariant } from '@/task/types';
import type { DatePreset, DateRange, FilterChipType } from '@/task/utils';
import type { StudentWorkCard } from '@/student/types/models';

export interface UseReportsTaskViewResult {
    statusFilter: FilterChipType;
    datePreset: DatePreset;
    dateRange: DateRange;
    page: number;
    cards: StudentWorkCard[];
    totalElements: number;
    totalPages: number;
    isLoading: boolean;
    isError: boolean;
    /** Режим вкладки «Завершено»: false — обычные задания, true — экзамен. */
    exam: boolean;
    /** Фильтр по варианту выполнения; null — любые варианты. */
    variantFilter: ExecutionVariant | null;
    completedAtFrom: string | null;
    completedAtTo: string | null;
    handleStatusChange: (status: FilterChipType) => void;
    handleDatePresetChange: (preset: DatePreset) => void;
    handleDatePresetClear: () => void;
    handleDateRangeChange: (range: DateRange) => void;
    handlePageChange: (page: number) => void;
    handleExamChange: (exam: boolean) => void;
    handleVariantFilterChange: (variant: ExecutionVariant | null) => void;
}

/**
 * Оркестрация страницы отчётов по заданиям: фильтры + загрузка + маппинг карточек.
 * Держит всю логику вне .tsx (см. FRONTEND_CODE_STYLE).
 */
export function useReportsTaskView(): UseReportsTaskViewResult {
    const {
        statusFilter,
        setStatusFilter,
        datePreset,
        setDatePreset,
        dateRange,
        setDateRange,
        page,
        setPage,
        apiParams,
    } = useTaskFilters();

    const [exam, setExam] = useState(false);
    const [variantFilter, setVariantFilter] = useState<ExecutionVariant | null>(null);

    const handleExamChange = useCallback((next: boolean) => {
        setExam(next);
    }, []);

    const handleVariantFilterChange = useCallback((variant: ExecutionVariant | null) => {
        setVariantFilter(variant);
        setPage(0);
    }, [setPage]);

    const handleStatusChange = useCallback((status: FilterChipType) => {
        setStatusFilter(status);
        setPage(0);
    }, [setStatusFilter, setPage]);

    const handleDatePresetChange = useCallback((preset: DatePreset) => {
        setDatePreset(preset);
        setPage(0);
    }, [setDatePreset, setPage]);

    const handleDatePresetClear = useCallback(() => {
        setDatePreset('all');
        setDateRange({ from: null, to: null });
        setPage(0);
    }, [setDatePreset, setDateRange, setPage]);

    const handleDateRangeChange = useCallback((range: DateRange) => {
        setDateRange(range);
    }, [setDateRange]);

    const handlePageChange = useCallback((nextPage: number) => {
        setPage(nextPage);
    }, [setPage]);

    const { works, totalElements, totalPages, isLoading, isError } = useStudentHomeworkData({
        ...apiParams,
        page,
        executionVariant: variantFilter,
    });

    const cards = useMappedHomework(works);

    return {
        statusFilter,
        datePreset,
        dateRange,
        page,
        cards,
        totalElements,
        totalPages,
        isLoading,
        isError,
        exam,
        variantFilter,
        completedAtFrom: apiParams.completedAtFrom ?? null,
        completedAtTo: apiParams.completedAtTo ?? null,
        handleStatusChange,
        handleDatePresetChange,
        handleDatePresetClear,
        handleDateRangeChange,
        handlePageChange,
        handleExamChange,
        handleVariantFilterChange,
    };
}
