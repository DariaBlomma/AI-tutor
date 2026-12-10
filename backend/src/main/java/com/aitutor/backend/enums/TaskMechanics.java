package com.aitutor.backend.enums;

/**
 * Механика задания (на уровне Task, а не TaskItem).
 * Ранее - ItemType на уровне TaskItem.
 */
public enum TaskMechanics {
    WORD_FORMATION,   // словообразование: prompt с ___ , answer из скобочной формы
    GAP_FILL,         // грамматический пропуск / выбор из опций
    TFNS,             // true / false / not stated: утверждение в prompt, материал (текст/аудио) — в tasks.context
    MATCHING          // сопоставление: data {text, correctAnswer, explanation?}, материал (аудио/заголовки) — в tasks.context
}
