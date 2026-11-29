import type { TaskAssignmentStatus } from '@/task/types';
import type { DatePreset } from '@/task/types/ui';

// Общие фильтры списка назначений (используются и учеником, и учителем).
export interface ReportsAssignmentFilters {
    page: number;
    size: number;
    sortBy?: 'deadline' | 'status' | 'createdAt';
    sortDirection?: 'asc' | 'desc';
    status?: TaskAssignmentStatus;
    deadlineFrom?: string | null;
    deadlineTo?: string | null;
    deadlineExcludeFrom?: string | null;
    createdAtFrom?: string | null;
    completedAtFrom?: string | null;
    completedAtTo?: string | null;
    datePreset?: DatePreset;
}
