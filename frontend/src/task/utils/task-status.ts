import type { TaskAssignmentStatus } from '@/task/types';

/** Preset date ranges for filtering. */
export type DatePreset = 'all' | 'today' | 'week' | 'month' | 'custom';

/** Date range with ISO string bounds. */
export interface DateRange {
    from: string | null;
    to: string | null;
}

/**
 * UI statuses for assignment cards and filter chips — user-facing meaning,
 * mapped from backend statuses (see getAssignmentStatusLabel).
 */
export enum UITaskStatus {
    NEW = 'new',
    URGENT = 'urgent',
    ASSIGNED = 'assigned',
    IN_PROGRESS = 'in-progress',
    PENDING_REVIEW = 'pending-review',
    NEEDS_REVISION = 'needs-revision',
    COMPLETED = 'completed',
    OVERDUE = 'overdue',
}

/**
 * Filter chip type for the homework page. UITaskStatus.ASSIGNED is badge-only
 * and intentionally not a chip: the backend cannot express "created more than
 * N days ago" (there is no createdAtTo param).
 */
export type FilterChipType = 'all' | Exclude<UITaskStatus, UITaskStatus.ASSIGNED>;

/** Days before the deadline that count as "Deadline soon" (deadline today included). */
export const URGENT_DEADLINE_DAYS = 3;

/** Days after creation that count as "created recently" (for "New"). */
export const CREATED_RECENTLY_DAYS = 14;

/**
 * Which date kind an assignment card shows, per UI status — exactly one date per card.
 * Dates live on the card as ISO strings: assigned (createdAt), deadline, completed (completedAt).
 */
/**
 * Слот даты карточки — ЧТО показываем (дата назначения / дедлайн / дата выполнения).
 * Не дубль UITaskStatus: тот отвечает на «какой бейдж у карточки» (8 значений),
 * этот — на «какая дата у карточки» (3 значения, отношение 8 → 3: у пяти статусов
 * общий дедлайн, у двух — дата назначения, у одного — дата выполнения).
 * Фолбэк-цепочки подстановки в resolveAssignmentDate (reports/utils) сгруппированы
 * по этим трём слотам — поэтому матрица статусов ведёт в слот, а не дублирует
 * цепочку на каждый из 8 статусов.
 */
export enum AssignmentDateKind {
    ASSIGNED = 'assigned',
    DEADLINE = 'deadline',
    COMPLETED = 'completed',
}

/**
 * Matrix "UI status → shown date":
 * - New / Assigned → date of assignment (the task was just set; the deadline is far away);
 * - Deadline soon / In progress / Pending review / Needs revision / Overdue → deadline;
 * - Completed → completion date.
 */
export const ASSIGNMENT_DATE_KIND_BY_STATUS: Record<UITaskStatus, AssignmentDateKind> = {
    [UITaskStatus.NEW]: AssignmentDateKind.ASSIGNED,
    [UITaskStatus.ASSIGNED]: AssignmentDateKind.ASSIGNED,
    [UITaskStatus.URGENT]: AssignmentDateKind.DEADLINE,
    [UITaskStatus.IN_PROGRESS]: AssignmentDateKind.DEADLINE,
    [UITaskStatus.PENDING_REVIEW]: AssignmentDateKind.DEADLINE,
    [UITaskStatus.NEEDS_REVISION]: AssignmentDateKind.DEADLINE,
    [UITaskStatus.COMPLETED]: AssignmentDateKind.COMPLETED,
    [UITaskStatus.OVERDUE]: AssignmentDateKind.DEADLINE,
};

/** Raw card dates the single shown date is resolved from (ISO strings, may be missing). */
export interface AssignmentDateSource {
    deadline: string | null | undefined;
    completedAt: string | null | undefined;
    createdAt: string | null | undefined;
}

/** Labels for UI statuses (card badges). */
export const UITASK_STATUS_LABELS: Record<UITaskStatus, string> = {
    [UITaskStatus.NEW]: 'Новое',
    [UITaskStatus.URGENT]: 'Скоро дедлайн',
    [UITaskStatus.ASSIGNED]: 'Назначено',
    [UITaskStatus.IN_PROGRESS]: 'В процессе',
    [UITaskStatus.PENDING_REVIEW]: 'На проверке',
    [UITaskStatus.NEEDS_REVISION]: 'На доработке',
    [UITaskStatus.COMPLETED]: 'Выполнено',
    [UITaskStatus.OVERDUE]: 'Просрочено',
};

/** Labels for filter chips. */
export const FILTER_CHIP_LABELS: Record<FilterChipType, string> = {
    all: 'Все',
    [UITaskStatus.NEW]: 'Новое',
    [UITaskStatus.URGENT]: 'Скоро дедлайн',
    [UITaskStatus.IN_PROGRESS]: 'В процессе',
    [UITaskStatus.PENDING_REVIEW]: 'На проверке',
    [UITaskStatus.NEEDS_REVISION]: 'На доработке',
    [UITaskStatus.COMPLETED]: 'Выполнено',
    [UITaskStatus.OVERDUE]: 'Просрочено',
};

/** Backend filter parameters for API requests (dates as thunks for fresh values). */
export interface BackendFilterParams {
    status?: TaskAssignmentStatus;
    deadlineFrom?: () => string;
    deadlineTo?: () => string;
    deadlineExcludeFrom?: () => string;
    createdAtFrom?: () => string;
    completedAtFrom?: () => string;
    completedAtTo?: () => string;
}

/** Minimal assignment shape needed for UI status calculation. */
export interface AssignmentStatusSource {
    status: TaskAssignmentStatus;
    deadline: string | null;
    createdAt: string | null;
}

/**
 * Returns full days until the deadline.
 * Negative — the deadline has passed. Infinity — no deadline.
 */
export function daysUntilDeadline(deadline: string | null | undefined): number {
    if (!deadline) return Infinity;
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const dl = new Date(deadline);
    dl.setHours(0, 0, 0, 0);
    const MS_PER_DAY = 24 * 60 * 60 * 1000;
    return Math.floor((dl.getTime() - now.getTime()) / MS_PER_DAY);
}

/** Returns ISO string for the start (00:00:00) of the local day N days ago. */
export function daysAgoToISO(daysAgo: number): string {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const date = new Date(now);
    date.setDate(now.getDate() - daysAgo);
    return date.toISOString();
}

/** Returns ISO string for the start (00:00:00) of the local day in N days. */
export function daysAheadToISO(daysAhead: number): string {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const date = new Date(now);
    date.setDate(now.getDate() + daysAhead);
    return date.toISOString();
}

/** Returns ISO string for the end (23:59:59.999) of the local day in N days. */
export function daysAheadEndOfDayToISO(daysAhead: number): string {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() + daysAhead);
    date.setHours(23, 59, 59, 999);
    return date.toISOString();
}

/** Checks whether the assignment was created within CREATED_RECENTLY_DAYS (inclusive). */
export function isCreatedRecently(createdAt: string | null | undefined): boolean {
    if (!createdAt) return false;

    // Same day granularity as daysUntilDeadline: both dates are floored to local midnight
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const created = new Date(createdAt);
    created.setHours(0, 0, 0, 0);

    const MS_PER_DAY = 24 * 60 * 60 * 1000;
    const daysDiff = Math.floor((today.getTime() - created.getTime()) / MS_PER_DAY);

    return daysDiff <= CREATED_RECENTLY_DAYS;
}

/**
 * True when the assignment matches the "New" rule:
 * ASSIGNED, the deadline is more than URGENT_DEADLINE_DAYS away (or absent),
 * and the assignment was created within CREATED_RECENTLY_DAYS.
 */
export function isNewAssignment(assignment: AssignmentStatusSource): boolean {
    return assignment.status === 'ASSIGNED'
        && daysUntilDeadline(assignment.deadline) > URGENT_DEADLINE_DAYS
        && isCreatedRecently(assignment.createdAt);
}

/**
 * Maps the assignment to a UI status (the status matrix):
 * - ASSIGNED + deadline passed (strictly before today) → Overdue
 * - ASSIGNED + deadline within URGENT_DEADLINE_DAYS (today included) → Deadline soon
 * - ASSIGNED + deadline far away or absent: New if created recently, otherwise Assigned
 * - EXPIRED → Overdue; IN_PROGRESS / PENDING_REVIEW / NEEDS_REVISION / COMPLETED → as is
 * - any other (cancelled/unknown) status → Assigned
 */
export function getAssignmentStatusLabel(assignment: AssignmentStatusSource): UITaskStatus {
    const { status, deadline, createdAt } = assignment;

    if (status === 'IN_PROGRESS') return UITaskStatus.IN_PROGRESS;
    if (status === 'PENDING_REVIEW') return UITaskStatus.PENDING_REVIEW;
    if (status === 'NEEDS_REVISION') return UITaskStatus.NEEDS_REVISION;
    if (status === 'COMPLETED') return UITaskStatus.COMPLETED;
    if (status === 'EXPIRED') return UITaskStatus.OVERDUE;

    if (status === 'ASSIGNED') {
        const days = daysUntilDeadline(deadline);
        if (days < 0) return UITaskStatus.OVERDUE;
        if (days <= URGENT_DEADLINE_DAYS) return UITaskStatus.URGENT;
        return isNewAssignment({ status, deadline, createdAt })
            ? UITaskStatus.NEW
            : UITaskStatus.ASSIGNED;
    }

    // Cancelled or unknown backend status — "Assigned", not "New"
    return UITaskStatus.ASSIGNED;
}

/**
 * Maps a backend status triple to a UI status.
 * Thin wrapper over getAssignmentStatusLabel, kept for backward compatibility.
 */
export function mapBackendStatusToUI(
    status: TaskAssignmentStatus,
    deadline: string | null | undefined,
    createdAt: string | null | undefined,
): UITaskStatus {
    return getAssignmentStatusLabel({ status, deadline: deadline ?? null, createdAt: createdAt ?? null });
}

/**
 * Resolved backend filter values matching the "New" rule (see isNewAssignment).
 * Shared by the New filter chip and the student dashboard "New assignments" block.
 */
export function getNewAssignmentFilter(): {
    status: TaskAssignmentStatus;
    createdAtFrom: string;
    deadlineExcludeFrom: string;
} {
    return {
        status: 'ASSIGNED',
        createdAtFrom: daysAgoToISO(CREATED_RECENTLY_DAYS),
        // Backend treats deadlineExcludeFrom as "deadline IS NULL OR deadline > value"
        deadlineExcludeFrom: daysAheadEndOfDayToISO(URGENT_DEADLINE_DAYS),
    };
}

/** Resolved backend filter values matching the "Deadline soon" rule. */
export function getUrgentAssignmentFilter(): {
    status: TaskAssignmentStatus;
    deadlineFrom: string;
    deadlineTo: string;
} {
    return {
        status: 'ASSIGNED',
        deadlineFrom: daysAheadToISO(0),
        deadlineTo: daysAheadEndOfDayToISO(URGENT_DEADLINE_DAYS),
    };
}

/**
 * Mapping of UI status to backend filter parameters.
 * Each status "knows" how to request its data from the API.
 */
export const UI_STATUS_TO_BACKEND: Record<Exclude<FilterChipType, 'all'>, BackendFilterParams> = {
    [UITaskStatus.NEW]: {
        status: 'ASSIGNED',
        createdAtFrom: () => getNewAssignmentFilter().createdAtFrom,
        deadlineExcludeFrom: () => getNewAssignmentFilter().deadlineExcludeFrom,
    },
    [UITaskStatus.URGENT]: {
        status: 'ASSIGNED',
        deadlineFrom: () => getUrgentAssignmentFilter().deadlineFrom,
        deadlineTo: () => getUrgentAssignmentFilter().deadlineTo,
    },
    [UITaskStatus.IN_PROGRESS]: {
        status: 'IN_PROGRESS',
    },
    [UITaskStatus.PENDING_REVIEW]: {
        status: 'PENDING_REVIEW',
    },
    [UITaskStatus.NEEDS_REVISION]: {
        status: 'NEEDS_REVISION',
    },
    [UITaskStatus.COMPLETED]: {
        status: 'COMPLETED',
    },
    [UITaskStatus.OVERDUE]: {
        status: 'EXPIRED',
    },
};
