import type { CompletedReportsQuery } from '@/reports/types';

/**
 * Query-параметры для эндпоинтов выполненных заданий (общие для ученика и учителя).
 * Незаданные/пустые границы периода не передаются; exam передаётся всегда.
 */
export function buildCompletedReportsQueryParams(
    query: CompletedReportsQuery,
): Record<string, string | boolean> {
    const params: Record<string, string | boolean> = { exam: query.exam };
    if (query.completedAtFrom) params.completedAtFrom = query.completedAtFrom;
    if (query.completedAtTo) params.completedAtTo = query.completedAtTo;
    return params;
}
