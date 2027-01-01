import { useCallback, useMemo } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';

import { DICTIONARY_STUDENT_LIST_ROUTE } from '@/dictionary/data';
import type { StudentVocabularyListQuery, UseStudentDictionaryListFiltersResult } from '@/dictionary/types';

/**
 * Фильтры страницы словарей ученика живут в URL (?scope=&mode=&courseId=): возврат на страницу
 * и смена таба их не сбрасывают.
 */
export function useStudentDictionaryListFilters(): UseStudentDictionaryListFiltersResult {
    const navigate = useNavigate({ from: DICTIONARY_STUDENT_LIST_ROUTE });
    const { scope, mode, courseId } = useSearch({ from: DICTIONARY_STUDENT_LIST_ROUTE });
    const filters = useMemo(() => ({ scope, mode, courseId }), [scope, mode, courseId]);

    // undefined-поля уходят из URL: Router не сериализует их в query, validateSearch их отбрасывает.
    const updateFilters = useCallback((patch: StudentVocabularyListQuery) => {
        void navigate({ to: DICTIONARY_STUDENT_LIST_ROUTE, search: (prev) => ({ ...prev, ...patch }) });
    }, [navigate]);

    return { filters, updateFilters };
}
