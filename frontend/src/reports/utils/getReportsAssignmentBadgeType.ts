import type { StudentWorkCard } from '@/student/types/models';
import type { UITaskStatus } from '@/task/utils';
import { getAssignmentStatusLabel } from '@/task/utils';

/**
 * Determines the UI status (badge) of an assignment card from backend data.
 * Delegates to the unified getAssignmentStatusLabel rule from task/utils/task-status.
 */
export function getReportsAssignmentBadgeType(card: StudentWorkCard): UITaskStatus {
    return getAssignmentStatusLabel(card);
}
