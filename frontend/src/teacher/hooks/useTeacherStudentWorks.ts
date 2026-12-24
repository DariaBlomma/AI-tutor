import { useReportsWorksPage } from '@/reports/hooks/useReportsWorksPage';
import { ReportsTeacherService } from '@/reports/services';
import type { UseReportsWorksPageResult } from '@/reports/hooks/useReportsWorksPage';
import type { ReportsAssignmentFilters } from '@/reports/types';

export type UseTeacherStudentWorksResult = UseReportsWorksPageResult;

/**
 * Назначения выбранного ученика (вкладка «Отчёты» учителя).
 * Запрос стартует только когда выбран ученик; при смене фильтров/ученика — авто-рефетч.
 */
export function useTeacherStudentWorks(
    studentId: number | null,
    filters: ReportsAssignmentFilters,
): UseTeacherStudentWorksResult {
    return useReportsWorksPage(
        [
            'teacher-student-works',
            studentId,
            filters.page,
            filters.status,
            filters.executionVariant,
            filters.deadlineFrom,
            filters.deadlineTo,
            filters.completedAtFrom,
            filters.completedAtTo,
            filters.datePreset,
        ],
        () => ReportsTeacherService.getStudentWorks(studentId as number, filters),
        studentId !== null,
    );
}
