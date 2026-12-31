// Строки словарей: маршруты и «пустой» search списка — в одном месте, чтобы не расползались литералы.

/** Список словарей учителя (таб «Словари» раздела «Курсы»). */
export const DICTIONARY_LIST_ROUTE = '/courses/dictionaries';

/** Полная форма: создание. */
export const DICTIONARY_CREATE_ROUTE = '/courses/dictionaries/new';

/** Полная форма: редактирование (id — параметр роута). */
export const DICTIONARY_EDIT_ROUTE = '/courses/dictionaries/$dictionaryId/edit';

/** Таб «Словари» внутри «ДЗ» (ученик): список словарей ученика. */
export const DICTIONARY_STUDENT_LIST_ROUTE = '/reports/dictionaries';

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
