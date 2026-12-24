import { useQuery } from '@tanstack/react-query';
import { AuthService } from '@/auth/services/AuthService';
import { ReportsStudentService, ReportsTeacherService } from '@/reports/services';
import type { ExecutionVariant } from '@/task/types';
import type { CompletedReportsQuery, ExamMonthReport } from '@/reports/types';

export interface UseExamCompletedReportsParams {
    /** Для учителя — выбранный ученик. Ученику не нужен. */
    studentId?: number | null;
    completedAtFrom?: string | null;
    completedAtTo?: string | null;
    /** Фильтр по варианту выполнения; не задан — любые варианты. */
    executionVariant?: ExecutionVariant | null;
    /** false — не запрашивать данные (активна другая вкладка). */
    enabled?: boolean;
}

export interface UseExamCompletedReportsResult {
    months: ExamMonthReport[];
    /** Есть ли выполненные экзаменационные задания вообще (без учёта периода). */
    anyCompletedExamWorks: boolean;
    isLoading: boolean;
    isError: boolean;
    reload: () => void;
}

/**
 * Сводка по экзаменационным заданиям (вкладка «Экзамен»):
 * месяцы → задания ЕГЭ (по механикам) → попытки с первичными баллами.
 * Роль определяет эндпоинт: учитель — по выбранному ученику, ученик — по себе.
 * Учителю запрос стартует только после выбора ученика.
 */
export function useExamCompletedReports(
    params: UseExamCompletedReportsParams = {},
): UseExamCompletedReportsResult {
    const role = AuthService.getUserRole();
    const isTeacher = AuthService.hasTeacherAccess();
    const { studentId = null, completedAtFrom = null, completedAtTo = null, executionVariant = null, enabled = true } = params;

    const query = useQuery({
        queryKey: ['completed-exam-reports', role, studentId, completedAtFrom, completedAtTo, executionVariant],
        queryFn: () => {
            const queryDto: CompletedReportsQuery = { completedAtFrom, completedAtTo, executionVariant };
            return isTeacher
                ? ReportsTeacherService.getExamCompletedReports(studentId as number, queryDto)
                : ReportsStudentService.getExamCompletedReports(queryDto);
        },
        enabled: enabled && (!isTeacher || studentId !== null),
        staleTime: 0,
    });

    return {
        months: query.data?.months ?? [],
        anyCompletedExamWorks: query.data?.anyCompletedExamWorks ?? false,
        isLoading: query.isLoading,
        isError: query.isError,
        reload: () => {
            void query.refetch();
        },
    };
}
