import { useDictionaryListQuery } from '@/dictionary/hooks/useDictionaryListQuery.ts';
import { DictionaryService } from '@/dictionary/services';
import type { UseDictionariesPageResult, VocabularyListQuery } from '@/dictionary/types';

/** Список словарей учителя по фильтрам (GET /api/vocabularies). */
export function useDictionariesPage(filters: VocabularyListQuery): UseDictionariesPageResult {
    const { items, isLoading, error } = useDictionaryListQuery(['dictionaries', 'list'], filters,
        () => DictionaryService.getVocabularies(filters));

    return {
        dictionaries: items,
        isLoading,
        error,
    };
}
