import type { TaskApiFilters } from '@/task/types/models';
import type { DatePreset, DateRange, FilterChipType } from '@/task/utils';

/** Результат useTaskFilters: статус, период и пагинация списка заданий. */
export interface UseTaskFiltersResult {
    statusFilter: FilterChipType;
    setStatusFilter: (status: FilterChipType) => void;
    datePreset: DatePreset;
    setDatePreset: (preset: DatePreset) => void;
    dateRange: DateRange;
    setDateRange: (range: DateRange) => void;
    page: number;
    setPage: (page: number) => void;
    apiParams: TaskApiFilters;
    resetFilters: () => void;
}
