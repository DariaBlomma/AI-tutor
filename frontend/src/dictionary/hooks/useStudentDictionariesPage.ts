import { useDictionaryListQuery } from '@/dictionary/hooks/useDictionaryListQuery.ts';
import { DictionaryService } from '@/dictionary/services';
import type { StudentVocabularyListQuery, UseStudentDictionariesPageResult } from '@/dictionary/types';

/** Список словарей ученика по фильтрам (GET /api/student/vocabularies). */
export function useStudentDictionariesPage(filters: StudentVocabularyListQuery): UseStudentDictionariesPageResult {
    const { items, isLoading, error } = useDictionaryListQuery(['student-dictionaries', 'list'], filters,
        () => DictionaryService.getStudentVocabularies(filters));

    return {
        dictionaries: items,
        isLoading,
        error,
    };
}
