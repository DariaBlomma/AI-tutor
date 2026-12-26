import { useCallback, useState } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useTaskFilters } from '@/task/hooks/useTaskFilters';
import { useMappedHomework } from '@/student/hooks/useMappedHomework';
import { useTeacherStudents } from '@/teacher/hooks/useTeacherStudents';
import { useTeacherStudentWorks } from '@/teacher/hooks/useTeacherStudentWorks';
import type { ExecutionVariant } from '@/task/types';
import type { DatePreset, DateRange, FilterChipType } from '@/task/utils';
import type { StudentBrief, StudentWorkCard } from '@/student/types/models';

export interface UseTeacherReportsTaskViewResult {
    // Выбор ученика
    students: StudentBrief[];
    studentsLoading: boolean;
    studentsError: boolean;
    selectedStudentId: number | null;
    handleStudentChange: (studentId: number | null) => void;

    // Фильтры
    statusFilter: FilterChipType;
    datePreset: DatePreset;
    dateRange: DateRange;
    page: number;

    // Данные
    cards: StudentWorkCard[];
    totalElements: number;
    totalPages: number;
    isLoading: boolean;
    isError: boolean;

    // Режим вкладки «Завершено»
    exam: boolean;
    completedAtFrom: string | null;
    completedAtTo: string | null;

    // Фильтр по варианту выполнения (null — любые варианты)
    variantFilter: ExecutionVariant | null;

    // Обработчики
    handleStatusChange: (status: FilterChipType) => void;
    handleDatePresetChange: (preset: DatePreset) => void;
    handleDatePresetClear: () => void;
    handleDateRangeChange: (range: DateRange) => void;
    handlePageChange: (page: number) => void;
    handleExamChange: (exam: boolean) => void;
    handleVariantFilterChange: (variant: ExecutionVariant | null) => void;
}

/**
 * Оркестрация страницы отчётов учителя: список учеников + фильтры + назначения выбранного ученика.
 * Показывает данные только после выбора ученика.
 */
export function useTeacherReportsTaskView(): UseTeacherReportsTaskViewResult {
    // Выбор ученика живёт в URL страницы («?student=...», см. validateSearch роута /reports):
    // единственный источник истины — адресная строка. Возврат по «К отчётам» со страницы
    // работы восстанавливает его, смена ученика сразу отражается в адресе (учителю можно
    // сохранить ссылку на отчёты конкретного ученика).
    const navigate = useNavigate();
    const search = useSearch({ from: '/reports/' });
    const selectedStudentId = search.student ?? null;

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

    const { students, isLoading: studentsLoading, isError: studentsError } = useTeacherStudents();

    const [exam, setExam] = useState(false);
    const [variantFilter, setVariantFilter] = useState<ExecutionVariant | null>(null);

    const handleExamChange = useCallback((next: boolean) => {
        setExam(next);
    }, []);

    const handleVariantFilterChange = useCallback((variant: ExecutionVariant | null) => {
        setVariantFilter(variant);
        setPage(0);
    }, [setPage]);

    const handleStudentChange = useCallback((studentId: number | null) => {
        void navigate({
            to: '/reports',
            search: { student: studentId ?? undefined },
        });
        setPage(0);
    }, [navigate, setPage]);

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

    const { works, totalElements, totalPages, isLoading, isError } = useTeacherStudentWorks(
        selectedStudentId,
        { ...apiParams, page, executionVariant: variantFilter },
    );

    const cards = useMappedHomework(works);

    return {
        students,
        studentsLoading,
        studentsError,
        selectedStudentId,
        handleStudentChange,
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
        completedAtFrom: apiParams.completedAtFrom ?? null,
        completedAtTo: apiParams.completedAtTo ?? null,
        variantFilter,
        handleStatusChange,
        handleDatePresetChange,
        handleDatePresetClear,
        handleDateRangeChange,
        handlePageChange,
        handleExamChange,
        handleVariantFilterChange,
    };
}
