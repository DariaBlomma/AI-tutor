// Заголовки колонок таблиц списков словарей — в порядке следования.

/** Список учителя (/courses/dictionaries). */
export const DICTIONARY_TABLE_COLUMNS = ['Название словаря', 'Слов', 'Ученики', 'Действия'] as const;

/** Список ученика (/reports/dictionaries). */
export const DICTIONARY_STUDENT_TABLE_COLUMNS = ['Название словаря', 'Слов', 'Streak', 'Действия'] as const;

/** Таблица слов на странице просмотра словаря. */
export const DICTIONARY_WORDS_TABLE_COLUMNS = ['Слово', 'Транскрипция', 'Перевод'] as const;
