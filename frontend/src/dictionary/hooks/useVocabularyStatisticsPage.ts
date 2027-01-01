import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { extractErrorMessage } from '@/core/api/utils/errors';
import { DictionaryService } from '@/dictionary/services';
import type { UseVocabularyStatisticsPageResult } from '@/dictionary/types';

/**
 * История и статистика словаря (GET /api/vocabularies/{id}/statistics) с фильтром ученика.
 * При смене фильтра прежние данные остаются до готовности новых (без мигания).
 */
export function useVocabularyStatisticsPage(dictionaryId: number, studentId: number | undefined): UseVocabularyStatisticsPageResult {
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ['dictionaries', 'statistics', dictionaryId, studentId ?? null],
        queryFn: () => DictionaryService.getVocabularyStatistics(dictionaryId, { studentId }),
        placeholderData: keepPreviousData,
    });

    return {
        statistics: data ?? null,
        isLoading,
        error: error ? extractErrorMessage(error as Error) : null,
        reload: () => void refetch(),
    };
}
