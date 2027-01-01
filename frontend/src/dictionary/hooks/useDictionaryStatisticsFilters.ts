import { useCallback } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';

import { DICTIONARY_STATISTICS_ROUTE, DICTIONARY_STATISTICS_ROUTE_ID } from '@/dictionary/data';
import type { UseDictionaryStatisticsFiltersResult } from '@/dictionary/types';

/**
 * Фильтр ученика страницы статистики живёт в URL (?studentId=) — прямая ссылка и возврат его
 * сохраняют. useSearch типизируется от id роута (с подчёркиванием), navigate — от URL-path.
 */
export function useDictionaryStatisticsFilters(): UseDictionaryStatisticsFiltersResult {
    const navigate = useNavigate({ from: DICTIONARY_STATISTICS_ROUTE });
    const { studentId } = useSearch({ from: DICTIONARY_STATISTICS_ROUTE_ID });

    const updateFilters = useCallback((nextStudentId: number | undefined) => {
        void navigate({
            to: DICTIONARY_STATISTICS_ROUTE,
            search: (prev) => ({ ...prev, studentId: nextStudentId }),
        });
    }, [navigate]);

    return { studentId, updateFilters };
}
