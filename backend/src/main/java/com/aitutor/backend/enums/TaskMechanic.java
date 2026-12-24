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
    SPEAKING_MONOLOGUE; // устная часть, монолог: rich-описание в tasks.context.description (+ 2 картинки у ЕГЭ), пунктов нет

    /** Устный формат: ответ записывается вне сайта, проверяет учитель (баллы — в work_reviews). */
    public boolean isSpeaking() {
        return this == SPEAKING_QUESTIONS || this == SPEAKING_INTERVIEW || this == SPEAKING_MONOLOGUE;
    }
}
