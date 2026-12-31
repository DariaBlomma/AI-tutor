// Строки словарей: маршруты и «пустой» search списка — в одном месте, чтобы не расползались литералы.

/** Список словарей учителя (таб «Словари» раздела «Курсы»). */
export const DICTIONARY_LIST_ROUTE = '/courses/dictionaries';

/** Полная форма: создание. */
export const DICTIONARY_CREATE_ROUTE = '/courses/dictionaries/new';

/** Полная форма: редактирование (id — параметр роута). */
export const DICTIONARY_EDIT_ROUTE = '/courses/dictionaries/$dictionaryId/edit';

/** Таб «Словари» внутри «ДЗ» (ученик): список словарей ученика. */
export const DICTIONARY_STUDENT_LIST_ROUTE = '/reports/dictionaries';

/** Экран прохождения словаря учеником (id — параметр роута). */
export const DICTIONARY_TRAINING_ROUTE = '/reports/dictionaries/$dictionaryId/training';

/** Детальный отчёт по попытке (id попытки — параметр роута). */
export const DICTIONARY_ATTEMPT_REPORT_ROUTE = '/reports/dictionaries/attempts/$attemptId';

/** Search списка без фильтров — обязателен в redirect/Link на роут с validateSearch. */
export const DICTIONARY_LIST_SEARCH_ALL = {
    scope: undefined,
    courseId: undefined,
    studentId: undefined,
};

/** Search списка ученика без фильтров. */
export const DICTIONARY_STUDENT_LIST_SEARCH_ALL = {
    courseId: undefined,
};
