import { useWorksPage } from '@/reports/hooks/useWorksPage';
import { TeacherReportsService } from '@/teacher/services';
import type { UseWorksPageResult } from '@/reports/hooks/useWorksPage';
import type { ReportsAssignmentFilters } from '@/reports/types';

export type UseTeacherStudentWorksResult = UseWorksPageResult;

/**
 * Назначения выбранного ученика (вкладка «Отчёты» учителя).
 * Запрос стартует только когда выбран ученик; при смене фильтров/ученика — авто-рефетч.
 */
export function useTeacherStudentWorks(
    studentId: number | null,
    filters: ReportsAssignmentFilters,
): UseTeacherStudentWorksResult {
    return useWorksPage(
        [
            'teacher-student-works',
            studentId,
            filters.page,
            filters.status,
            filters.deadlineFrom,
            filters.deadlineTo,
            filters.completedAtFrom,
            filters.completedAtTo,
            filters.datePreset,
        ],
        () => TeacherReportsService.getStudentWorks(studentId as number, filters),
        studentId !== null,
    );
}
