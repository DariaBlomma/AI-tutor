import { useCallback, useMemo } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';

import { DICTIONARY_LIST_ROUTE } from '@/dictionary/data';
import type { UseDictionaryListFiltersResult, VocabularyListQuery } from '@/dictionary/types';

/**
 * Фильтры страницы «Словари» живут в URL (?scope=&mode=&courseId=&studentId=): возврат на страницу
 * и смена таба их не сбрасывают.
 */
export function useDictionaryListFilters(): UseDictionaryListFiltersResult {
    const navigate = useNavigate({ from: DICTIONARY_LIST_ROUTE });
    const { scope, mode, courseId, studentId } = useSearch({ from: DICTIONARY_LIST_ROUTE });
    const filters = useMemo(() => ({ scope, mode, courseId, studentId }), [scope, mode, courseId, studentId]);

    // undefined-поля уходят из URL: Router не сериализует их в query, validateSearch их отбрасывает.
    const updateFilters = useCallback((patch: VocabularyListQuery) => {
        void navigate({ to: DICTIONARY_LIST_ROUTE, search: (prev) => ({ ...prev, ...patch }) });
    }, [navigate]);

    return { filters, updateFilters };
}
