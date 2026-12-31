import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { extractErrorMessage } from '@/core/api/utils/errors';
import type { UseDictionaryListQueryResult } from '@/dictionary/types';

/**
 * Общий запрос списка словарей (учителя и ученика): ключ — сам набор фильтров. При смене фильтров
 * прежние строки остаются на месте до готовности новых данных (без мигания).
 */
export function useDictionaryListQuery<T>(
    queryKey: ReadonlyArray<string>,
    filters: object,
    fetcher: () => Promise<T[]>,
): UseDictionaryListQueryResult<T> {
    const { data, isLoading, error } = useQuery({
        queryKey: [...queryKey, filters],
        queryFn: fetcher,
        placeholderData: keepPreviousData,
    });

    return {
        items: data ?? [],
        isLoading,
        error: error ? extractErrorMessage(error as Error) : null,
    };
}
