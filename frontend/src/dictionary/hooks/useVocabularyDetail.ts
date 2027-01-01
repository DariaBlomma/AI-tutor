import { useQuery } from '@tanstack/react-query';

import { extractErrorMessage } from '@/core/api/utils/errors';
import { DictionaryService } from '@/dictionary/services';

/**
 * Словарь целиком (GET /api/vocabularies/{id}): форма редактирования и страница просмотра.
 * Без id (создание) запрос не идёт.
 */
export function useVocabularyDetail(dictionaryId?: number) {
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ['dictionaries', 'detail', dictionaryId],
        queryFn: () => DictionaryService.getVocabulary(dictionaryId ?? 0),
        enabled: dictionaryId !== undefined,
    });
    return {
        dictionary: data ?? null,
        isLoading: dictionaryId !== undefined && isLoading,
        error: error ? extractErrorMessage(error as Error) : null,
        reload: () => void refetch(),
    };
}
