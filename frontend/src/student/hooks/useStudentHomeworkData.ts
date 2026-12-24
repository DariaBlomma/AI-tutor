import { useReportsWorksPage } from '@/reports/hooks/useReportsWorksPage';
import { StudentDashboardService } from '@/student/services/StudentDashboardService';
import type { UseReportsWorksPageResult } from '@/reports/hooks/useReportsWorksPage';
import type { ReportsAssignmentFilters } from '@/reports/types';

export type UseStudentHomeworkDataResult = UseReportsWorksPageResult;

/** Задания ученика для страницы «Домашние задания» (общий useReportsWorksPage). */
export function useStudentHomeworkData(filters: ReportsAssignmentFilters): UseStudentHomeworkDataResult {
    return useReportsWorksPage(
        ['student-homework', filters.page, filters.status, filters.executionVariant, filters.deadlineFrom, filters.deadlineTo, filters.deadlineExcludeFrom, filters.createdAtFrom, filters.datePreset],
        () => StudentDashboardService.getWorks(filters),
    );
}
