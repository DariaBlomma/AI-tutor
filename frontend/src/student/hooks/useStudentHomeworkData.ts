import { useWorksPage } from '@/reports/hooks/useWorksPage';
import { StudentDashboardService } from '@/student/services/StudentDashboardService';
import type { UseWorksPageResult } from '@/reports/hooks/useWorksPage';
import type { ReportsAssignmentFilters } from '@/reports/types';

export type UseStudentHomeworkDataResult = UseWorksPageResult;

/** Задания ученика для страницы «Домашние задания» (общий useWorksPage). */
export function useStudentHomeworkData(filters: ReportsAssignmentFilters): UseStudentHomeworkDataResult {
    return useWorksPage(
        ['student-homework', filters.page, filters.status, filters.deadlineFrom, filters.deadlineTo, filters.deadlineExcludeFrom, filters.createdAtFrom, filters.datePreset],
        () => StudentDashboardService.getWorks(filters),
    );
}
