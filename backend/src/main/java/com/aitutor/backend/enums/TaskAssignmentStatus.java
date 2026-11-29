package com.aitutor.backend.enums;

/**
 * Статус назначения задания ученику (student_work.status).
 * Оценок в системе нет — только факт выполнения и проверки:
 * ASSIGNED        — назначено учителем, ученик ещё не начинал;
 * IN_PROGRESS     — ученик начал выполнение;
 * COMPLETED       — выполнено;
 * CANCELLED       — отменено учителем;
 * EXPIRED         — дедлайн истёк, автоперевод фоновой задачей;
 * PENDING_REVIEW  — работа отправлена учеником и ожидает проверки учителем;
 * NEEDS_REVISION  — учитель вернул работу ученику на доработку.
 */
public enum TaskAssignmentStatus {
    ASSIGNED,
    IN_PROGRESS,
    COMPLETED,
    CANCELLED,
    EXPIRED,
    PENDING_REVIEW,
    NEEDS_REVISION
}
