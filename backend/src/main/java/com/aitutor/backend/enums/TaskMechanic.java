package com.aitutor.backend.enums;

/**
 * Механика задания (на уровне Task, а не TaskItem).
 * Ранее - ItemType на уровне TaskItem.
 */
public enum TaskMechanic {
    WORD_FORMATION,   // словообразование: prompt с ___ , answer из скобочной формы
    GAP_FILL,         // грамматический пропуск / выбор из опций
    TFNS,             // true / false / not stated: утверждение в prompt, материал (текст/аудио) — в tasks.context
    MATCHING,         // сопоставление: data {text, correctAnswer, explanation?}, материал (аудио/заголовки) — в tasks.context
    SPEAKING_QUESTIONS, // устная часть, диалог-расспрос: вопросы — task_items.prompt без эталона, ответ ученик записывает устно
    SPEAKING_INTERVIEW, // устная часть, интервью: материал — аудио в tasks.context, пунктов нет
    SPEAKING_MONOLOGUE, // устная часть, монолог: rich-описание в tasks.context.description (+ 2 картинки у ЕГЭ), пунктов нет
    READING_ALOUD,    // устная часть, чтение вслух: текст задания — tasks.context.description, пунктов нет
    PERSONAL_LETTER,  // личное письмо: текст письма — tasks.context.description, пунктов нет, проверяет учитель
    ESSAY;            // эссе: два варианта (таблица/график) в tasks.context + 2 картинки, пунктов нет, проверяет учитель

    /**
     * Задание ручной проверки: ответ сдаётся учителю (work_reviews, scoring_model = manual),
     * авто-подсчёта нет. Устная часть + письмо + эссе. Ранее называлось isSpeaking().
     */
    public boolean isManualReview() {
        return this == SPEAKING_QUESTIONS || this == SPEAKING_INTERVIEW || this == SPEAKING_MONOLOGUE
                || this == READING_ALOUD || this == PERSONAL_LETTER || this == ESSAY;
    }

    /**
     * Устный ответ записывается учеником в браузере и сдаётся с работой (миграция 030).
     * Подмножество ручной проверки: письмо и эссе сдаются без записи.
     */
    public boolean isRecordedAnswer() {
        return this == SPEAKING_QUESTIONS || this == SPEAKING_INTERVIEW || this == SPEAKING_MONOLOGUE
                || this == READING_ALOUD;
    }
}
