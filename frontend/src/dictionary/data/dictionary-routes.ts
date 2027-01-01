// Строки словарей: маршруты и «пустой» search списка — в одном месте, чтобы не расползались литералы.

/** Список словарей учителя (таб «Словари» раздела «Курсы»). */
export const DICTIONARY_LIST_ROUTE = '/courses/dictionaries';

/** Полная форма: создание. */
export const DICTIONARY_CREATE_ROUTE = '/courses/dictionaries/new';

/** Полная форма: редактирование (id — параметр роута). */
export const DICTIONARY_EDIT_ROUTE = '/courses/dictionaries/$dictionaryId/edit';

/** Просмотр словаря (id — параметр роута): 👁 в строке списка учителя. */
export const DICTIONARY_VIEW_ROUTE = '/courses/dictionaries/$dictionaryId';

/** История и статистика словаря у учителя: URL-path для navigate/Link (search обязателен —
 *  роут валидирует ?studentId=). */
export const DICTIONARY_STATISTICS_ROUTE = '/courses/dictionaries/$dictionaryId/statistics';

/** Тот же роут по id (id не префикс id просмотра): нужен useSearch({ from }). */
export const DICTIONARY_STATISTICS_ROUTE_ID = '/courses/dictionaries_/$dictionaryId/statistics';

/** Проверка «Произношения» учителем (id — параметр роута, studentId — search): наушники в строке списка. */
export const DICTIONARY_REVIEW_ROUTE = '/courses/dictionaries/$dictionaryId/review';

/** Тот же роут по id: нужен useSearch({ from }). */
export const DICTIONARY_REVIEW_ROUTE_ID = '/courses/dictionaries_/$dictionaryId/review';

/** Таб «Словари» внутри «ДЗ» (ученик): список словарей ученика. */
export const DICTIONARY_STUDENT_LIST_ROUTE = '/reports/dictionaries';

/** Экран прохождения словаря учеником (id — параметр роута). */
export const DICTIONARY_TRAINING_ROUTE = '/reports/dictionaries/$dictionaryId/training';

/** Детальный отчёт по попытке (id попытки — параметр роута). */
export const DICTIONARY_ATTEMPT_REPORT_ROUTE = '/reports/dictionaries/attempts/$attemptId';

/** Search списка без фильтров — обязателен в redirect/Link на роут с validateSearch. */
export const DICTIONARY_LIST_SEARCH_ALL = {
    scope: undefined,
    mode: undefined,
    courseId: undefined,
    studentId: undefined,
};

/** Search списка ученика без фильтров. */
export const DICTIONARY_STUDENT_LIST_SEARCH_ALL = {
    scope: undefined,
    mode: undefined,
    courseId: undefined,
};
