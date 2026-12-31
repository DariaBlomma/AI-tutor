import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { extractErrorMessage } from '@/core/api/utils/errors';
import { DictionaryService } from '@/dictionary/services';
import type { UseDictionariesPageResult, VocabularyListQuery } from '@/dictionary/types';

/** Список словарей по фильтрам (GET /api/vocabularies); ключ запроса — сам набор фильтров.
 *  При смене фильтров прежняя таблица остаётся на месте до готовности новых данных (без мигания). */
export function useDictionariesPage(filters: VocabularyListQuery): UseDictionariesPageResult {
    const { data, isLoading, error } = useQuery({
        queryKey: ['dictionaries', 'list', filters],
        queryFn: () => DictionaryService.getVocabularies(filters),
        placeholderData: keepPreviousData,
    });

    return {
        dictionaries: data ?? [],
        isLoading,
        error: error ? extractErrorMessage(error as Error) : null,
    };
}
