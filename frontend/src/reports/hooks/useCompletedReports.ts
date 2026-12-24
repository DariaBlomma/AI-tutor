import { useQuery } from '@tanstack/react-query';
import { AuthService } from '@/auth/services/AuthService';
import { ReportsStudentService, ReportsTeacherService } from '@/reports/services';
import type { ExecutionVariant } from '@/task/types';
import type { CompletedReportsQuery, MonthReport } from '@/reports/types';

export interface UseCompletedReportsParams {
    /** Для учителя — выбранный ученик. Ученику не нужен. */
    studentId?: number | null;
    completedAtFrom?: string | null;
    completedAtTo?: string | null;
    /** Фильтр по варианту выполнения; не задан — любые варианты. */
    executionVariant?: ExecutionVariant | null;
    /** false — не запрашивать данные (активна другая вкладка). */
    enabled?: boolean;
}

export interface UseCompletedReportsResult {
    months: MonthReport[];
    isLoading: boolean;
    isError: boolean;
    reload: () => void;
}

/**
 * Сводка по выполненным обычным заданиям (вкладка «Завершено» → «Обычные задания»).
 * Роль определяет эндпоинт: учитель — по выбранному ученику, ученик — по себе.
 * Учителю запрос стартует только после выбора ученика.
 */
export function useCompletedReports(params: UseCompletedReportsParams = {}): UseCompletedReportsResult {
    const role = AuthService.getUserRole();
    const isTeacher = AuthService.hasTeacherAccess();
    const { studentId = null, completedAtFrom = null, completedAtTo = null, executionVariant = null, enabled = true } = params;

    const query = useQuery({
        queryKey: ['completed-reports', role, studentId, completedAtFrom, completedAtTo, executionVariant],
        queryFn: () => {
            const queryDto: CompletedReportsQuery = { completedAtFrom, completedAtTo, executionVariant };
            return isTeacher
                ? ReportsTeacherService.getCompletedReports(studentId as number, queryDto)
                : ReportsStudentService.getCompletedReports(queryDto);
        },
        enabled: enabled && (!isTeacher || studentId !== null),
        staleTime: 0,
    });

    return {
        months: query.data?.months ?? [],
        isLoading: query.isLoading,
        isError: query.isError,
        reload: () => {
            void query.refetch();
        },
    };
}
