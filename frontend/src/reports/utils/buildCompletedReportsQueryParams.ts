import type { CompletedReportsQuery } from '@/reports/types';

/**
 * Query-параметры для эндпоинтов выполненных заданий (общие для ученика и учителя,
 * обычные и экзаменационные). Незаданные/пустые границы периода и вариант
 * выполнения не передаются (вариант не задан — любые).
 */
export function buildCompletedReportsQueryParams(
    query: CompletedReportsQuery,
): Record<string, string> {
    const params: Record<string, string> = {};
    if (query.completedAtFrom) params.completedAtFrom = query.completedAtFrom;
    if (query.completedAtTo) params.completedAtTo = query.completedAtTo;
    if (query.executionVariant) params.executionVariant = query.executionVariant;
    return params;
}
