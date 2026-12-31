package com.aitutor.backend.enums;

/**
 * Статус тренировки словаря — те же значения, что у работы ученика (TaskAssignmentStatus):
 * IN_PROGRESS     — ученик проходит, ответы сохраняются по ходу, попытку можно продолжить;
 * PENDING_REVIEW  — «Произношение» сдано (все записи загружены), ждёт отметок учителя;
 * COMPLETED       — выполнен: «Новые слова» проверяются сразу, «Произношение» — после проверки.
 */
public enum VocabularyAttemptStatus {
    IN_PROGRESS,
    PENDING_REVIEW,
    COMPLETED
}
