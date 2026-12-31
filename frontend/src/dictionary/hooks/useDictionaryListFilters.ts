import { useCallback, useMemo } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';

import type { UseDictionaryListFiltersResult, VocabularyListQuery } from '@/dictionary/types';
import { getDictionaryStudentColumn } from '@/dictionary/utils';

const LIST_ROUTE = '/courses/dictionaries';

/**
 * Фильтры страницы «Словари» живут в URL (?scope=&courseId=&studentId=): возврат на страницу
 * и смена таба их не сбрасывают. Колонка про учеников выводится из фильтров (getDictionaryStudentColumn).
 */
export function useDictionaryListFilters(): UseDictionaryListFiltersResult {
    const navigate = useNavigate({ from: LIST_ROUTE });
    const { scope, courseId, studentId } = useSearch({ from: LIST_ROUTE });
    const filters = useMemo(() => ({ scope, courseId, studentId }), [scope, courseId, studentId]);

    // undefined-поля уходят из URL: Router не сериализует их в query, validateSearch их отбрасывает.
    const updateFilters = useCallback((patch: VocabularyListQuery) => {
        void navigate({ to: LIST_ROUTE, search: (prev) => ({ ...prev, ...patch }) });
    }, [navigate]);

    return { filters, studentColumn: getDictionaryStudentColumn(filters), updateFilters };
}
