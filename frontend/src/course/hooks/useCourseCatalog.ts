import { useQuery } from '@tanstack/react-query';

import { CourseCatalogService } from '@/course/services';
import type { UseCourseCatalogResult } from '@/course/types';

/** Каталог «курсы → уроки» (GET /api/catalog/courses) с кэшем 5 минут — источник опций выбора курса. */
export function useCourseCatalog(): UseCourseCatalogResult {
    const { data, isLoading, isError, error } = useQuery({
        queryKey: ['course-catalog'],
        queryFn: () => CourseCatalogService.getCatalog(),
        staleTime: 5 * 60 * 1000,
    });

    return {
        courses: data ?? [],
        isLoading,
        isError,
        error,
    };
}
