import { useQuery } from '@tanstack/react-query';
import { AuthService } from '@/auth/services/AuthService';
import { ReportsStudentService, ReportsTeacherService } from '@/reports/services';
import type { MonthReport } from '@/reports/types';

export interface UseCompletedReportsParams {
    /** Для учителя — выбранный ученик. Ученику не нужен. */
    studentId?: number | null;
    completedAtFrom?: string | null;
    completedAtTo?: string | null;
    /** true — экзаменационные задания (сейчас заглушка), false — обычные. */
    exam?: boolean;
}

export interface UseCompletedReportsResult {
    months: MonthReport[];
    isLoading: boolean;
    isError: boolean;
    reload: () => void;
}

/**
 * Сводка по выполненным заданиям (вкладка «Завершено»).
 * Роль определяет эндпоинт: учитель — по выбранному ученику, ученик — по себе.
 * Учителю запрос стартует только после выбора ученика.
 */
export function useCompletedReports(params: UseCompletedReportsParams = {}): UseCompletedReportsResult {
    const role = AuthService.getUserRole();
    const isTeacher = AuthService.hasTeacherAccess();
    const { studentId = null, completedAtFrom = null, completedAtTo = null, exam = false } = params;

    const query = useQuery({
        queryKey: ['completed-reports', role, studentId, exam, completedAtFrom, completedAtTo],
        queryFn: () =>
            isTeacher
                ? ReportsTeacherService.getCompletedReports(studentId as number, { completedAtFrom, completedAtTo, exam })
                : ReportsStudentService.getCompletedReports({ completedAtFrom, completedAtTo, exam }),
        enabled: !isTeacher || studentId !== null,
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
