import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import { AssignmentDateKind, ASSIGNMENT_DATE_KIND_BY_STATUS, UITaskStatus } from '@/task/utils';
import type { AssignmentDateSource } from '@/task/utils';

// Форматирование дат карточки назначения («до 20 ноября», «20 ноября 2025»).

export function formatDeadline(isoString: string | null | undefined): string {
    if (!isoString) return '';
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '';
    return `до ${format(date, 'd MMMM', { locale: ru })}`;
}

export function formatCompletedAt(isoString: string | null | undefined): string {
    return formatFullDate(isoString);
}

export function formatAssignedAt(isoString: string | null | undefined): string {
    return formatFullDate(isoString);
}

function formatFullDate(isoString: string | null | undefined): string {
    if (!isoString) return '';
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '';
    return format(date, 'd MMMM yyyy', { locale: ru });
}

/**
 * Единственная дата карточки назначения по её UI-статусу (матрица ASSIGNMENT_DATE_KIND_BY_STATUS).
 * Если дата основного вида в данных отсутствует (или битая) — фолбэк: COMPLETED → deadline →
 * assigned; DEADLINE → assigned; ASSIGNED → deadline. Ни одной даты нет — null.
 */
export function resolveAssignmentDate(statusType: UITaskStatus, dates: AssignmentDateSource): string | null {
    const kind = ASSIGNMENT_DATE_KIND_BY_STATUS[statusType];

    const deadline = formatDeadline(dates.deadline);
    const completedAt = formatCompletedAt(dates.completedAt);
    const assignedAt = formatAssignedAt(dates.createdAt);

    switch (kind) {
        case AssignmentDateKind.COMPLETED:
            return completedAt || deadline || assignedAt || null;
        case AssignmentDateKind.DEADLINE:
            return deadline || assignedAt || null;
        case AssignmentDateKind.ASSIGNED:
            return assignedAt || deadline || null;
    }
}
