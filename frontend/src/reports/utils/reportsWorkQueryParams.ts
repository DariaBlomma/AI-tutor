import type { ReportsAssignmentFilters } from '@/reports/types';

/**
 * Формирует query-параметры для списка назначений (общие для ученика и учителя).
 * Пустые/незаданные значения не передаются.
 */
export function buildReportsWorkQueryParams(filters?: ReportsAssignmentFilters): Record<string, string> {
    const params = new URLSearchParams();
    params.append('page', String(filters?.page ?? 0));
    params.append('size', String(filters?.size ?? 100));
    if (filters?.sortBy) params.append('sort', filters.sortBy);
    if (filters?.sortDirection) params.append('direction', filters.sortDirection);
    if (filters?.status) params.append('status', filters.status);
    if (filters?.executionVariant) params.append('executionVariant', filters.executionVariant);
    if (filters?.deadlineFrom) params.append('deadlineFrom', filters.deadlineFrom);
    if (filters?.deadlineTo) params.append('deadlineTo', filters.deadlineTo);
    if (filters?.deadlineExcludeFrom) params.append('deadlineExcludeFrom', filters.deadlineExcludeFrom);
    if (filters?.createdAtFrom) params.append('createdAtFrom', filters.createdAtFrom);
    if (filters?.completedAtFrom) params.append('completedAtFrom', filters.completedAtFrom);
    if (filters?.completedAtTo) params.append('completedAtTo', filters.completedAtTo);
    return Object.fromEntries(params);
}
