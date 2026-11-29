import type { StudentWorkCard } from '@/student/types/models';
import type { UITaskStatus } from '@/task/types/ui';
import { mapBackendStatusToUI } from '@/task/types/ui';

/**
 * Определяет UI-статус (бейдж) карточки назначения на основе бэкенд-данных.
 * Делегирует в mapBackendStatusToUI из task/types/ui.
 */
export function getReportsAssignmentBadgeType(card: StudentWorkCard): UITaskStatus {
    return mapBackendStatusToUI(card.status, card.deadline, card.createdAt);
}
