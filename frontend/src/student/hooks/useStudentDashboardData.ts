import { useQueries } from '@tanstack/react-query';
import { StudentDashboardService } from '@/student/services/StudentDashboardService';
import type { ReportsAssignmentResponse } from '@/reports/types';
import { extractErrorMessage } from '@/core/api/utils/errors';
import { getNewAssignmentFilter } from '@/task/utils';

/** Result of useStudentDashboardData — two blocks of data. */
export interface UseStudentDashboardDataResult {
    block1: ReportsAssignmentResponse[]; // "Needs doing" — HIGH priority
    block2: ReportsAssignmentResponse[]; // "New assignments" — LOW priority
    isLoading: boolean;
    isError: boolean;
    error: string | null;
    refetch: () => void;
}

const PAGE_SIZE = 10;

/**
 * Loads dashboard data with server-side pagination.
 * Runs two parallel queries — PAGE_SIZE items per block.
 * Filtering is done on the backend.
 */
export function useStudentDashboardData(): UseStudentDashboardDataResult {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const deadlineTo = new Date(todayStart);
    deadlineTo.setDate(deadlineTo.getDate() + 14);

    // Block 2 reuses the unified "New" rule (see task/utils/task-status.ts)
    const newAssignmentFilter = getNewAssignmentFilter();

    const [block1Query, block2Query] = useQueries({
        queries: [
            // Block 1: "Needs doing" — status=ASSIGNED|IN_PROGRESS, deadline from today up to +14 days
            {
                queryKey: ['student', 'dashboard', 'block1'],
                queryFn: () => StudentDashboardService.getWorks({
                    page: 0,
                    size: PAGE_SIZE,
                    sortBy: 'deadline',
                    sortDirection: 'asc',
                    status: 'ASSIGNED',
                    deadlineFrom: todayStart.toISOString(),
                    deadlineTo: deadlineTo.toISOString(),
                }),
                staleTime: 5 * 60 * 1000,
                retry: 2,
            },
            // Block 2: "New assignments" — same rule as the "New" filter chip
            {
                queryKey: ['student', 'dashboard', 'block2'],
                queryFn: () => StudentDashboardService.getWorks({
                    page: 0,
                    size: PAGE_SIZE,
                    sortBy: 'createdAt',
                    sortDirection: 'desc',
                    ...newAssignmentFilter,
                }),
                staleTime: 5 * 60 * 1000,
                retry: 2,
            },
        ],
    });

    const isLoading = block1Query.isLoading || block2Query.isLoading;
    const isError = block1Query.isError || block2Query.isError;
    const error = block1Query.error != null
        ? extractErrorMessage(block1Query.error)
        : block2Query.error != null
            ? extractErrorMessage(block2Query.error)
            : null;

    const block1 = (block1Query.data?.content ?? []);
    const block2 = (block2Query.data?.content ?? []);

    return {
        block1,
        block2,
        isLoading,
        isError,
        error,
        refetch: () => {
            block1Query.refetch();
            block2Query.refetch();
        },
    };
}
