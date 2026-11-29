import { useQuery } from '@tanstack/react-query';
import type { ReportsAssignmentPage, ReportsAssignmentResponse } from '@/reports/types';

export interface UseReportsWorksPageResult {
    works: ReportsAssignmentResponse[];
    totalElements: number;
    totalPages: number;
    isLoading: boolean;
    isError: boolean;
    error: Error | null;
    reload: () => void;
}

/**
 * Общий хук загрузки страницы назначений (для ученика и учителя).
 * Принимает готовый queryKey и функцию запроса — чтобы не дублировать boilerplate useQuery.
 */
export function useReportsWorksPage(
    queryKey: unknown[],
    fetchPage: () => Promise<ReportsAssignmentPage>,
    enabled: boolean = true,
): UseReportsWorksPageResult {
    const { data, isLoading, isError, error, refetch } = useQuery({
        queryKey,
        queryFn: fetchPage,
        staleTime: 0,
        enabled,
    });

    return {
        works: data?.content ?? [],
        totalElements: data?.totalElements ?? 0,
        totalPages: data?.totalPages ?? 0,
        isLoading,
        isError,
        error,
        reload: () => refetch(),
    };
}
