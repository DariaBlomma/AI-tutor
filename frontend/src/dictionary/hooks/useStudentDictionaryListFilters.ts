import { useCallback, useMemo } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';

import { DICTIONARY_STUDENT_LIST_ROUTE } from '@/dictionary/data';
import type { StudentVocabularyListQuery, UseStudentDictionaryListFiltersResult } from '@/dictionary/types';

/**
 * Фильтр «Курс» страницы словарей ученика живёт в URL (?courseId=): возврат на страницу
 * и смена таба его не сбрасывают.
 */
export function useStudentDictionaryListFilters(): UseStudentDictionaryListFiltersResult {
    const navigate = useNavigate({ from: DICTIONARY_STUDENT_LIST_ROUTE });
    const { courseId } = useSearch({ from: DICTIONARY_STUDENT_LIST_ROUTE });
    const filters = useMemo(() => ({ courseId }), [courseId]);

    // undefined-поля уходят из URL: Router не сериализует их в query, validateSearch их отбрасывает.
    const updateFilters = useCallback((patch: StudentVocabularyListQuery) => {
        void navigate({ to: DICTIONARY_STUDENT_LIST_ROUTE, search: (prev) => ({ ...prev, ...patch }) });
    }, [navigate]);

    return { filters, updateFilters };
}
