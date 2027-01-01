// Страницы «Словари» (учитель — список учителя, ученик — список ученика): пропсы общих блоков
// таблицы, фильтров, строк и результаты хуков.
import type { ReactNode } from 'react';

import type { BaseSelectOption } from '@/shared/ui-kit/BaseSelectSingle/types';
import type { SectionTabItem } from '@/shared/widgets/SectionTabs/types';
import type {
    StudentVocabularyListItem,
    StudentVocabularyListQuery,
    VocabularyListItem,
    VocabularyListQuery,
} from '@/dictionary/types/models';

/** Пропсы страницы «Словари»; табы — вторичное меню раздела. */
export interface DictionaryListViewProps {
    tabs?: ReadonlyArray<SectionTabItem>;
}

/** Пропсы фильтров списка учителя: текущие значения и запись нового набора (частично). */
export interface DictionaryFiltersProps {
    filters: VocabularyListQuery;
    onChange: (patch: VocabularyListQuery) => void;
}

/** Пропсы фильтров списка ученика: одно поле «Курс». */
export interface DictionaryStudentFiltersProps {
    filters: StudentVocabularyListQuery;
    onChange: (patch: StudentVocabularyListQuery) => void;
}

/** Результат хука удаления словарей: состояние и три операции; после успеха списки обновляются сами. */
export interface UseDictionaryDeletionResult {
    /** true — удаление в полёте (кнопки попапа заблокированы). */
    busy: boolean;
    /** Текст ошибки последнего удаления или null. */
    error: string | null;
    /** Сбросить ошибку (закрытие попапа). */
    clearError: () => void;
    /** Физически удалить один словарь. */
    deleteVocabulary: (id: number) => Promise<void>;
    /** Физически удалить все индивидуальные словари ученика. */
    deleteByStudent: (studentId: number) => Promise<void>;
    /** Физически удалить все словари курса (админ). */
    deleteByCourse: (courseId: number) => Promise<void>;
}

/** Пропсы таблицы учителя: фильтры — конфигурация запроса. */
export interface DictionaryTableProps {
    filters: VocabularyListQuery;
}

/** Пропсы таблицы ученика: фильтры — конфигурация запроса. */
export interface DictionaryStudentTableProps {
    filters: StudentVocabularyListQuery;
}

/** Пропсы страницы просмотра словаря (id — параметр роута). */
export interface DictionaryViewProps {
    dictionaryId: number;
}

/** Пропсы строки таблицы учителя: просмотр (глаз) ведёт на onOpen, правка (карандаш) доступна,
 *  когда canEdit и ведёт на onEdit; статистика (график) — на onStatistics; наушники у «Произношения»
 *  рисуются всегда, включены когда canReview и ведут на onReview, reviewBtnRef собирает якорь
 *  попапа-подсказки; удаление (корзина) рисуется, когда canDelete, ведёт на onDelete, а deleteBtnRef
 *  собирает якорь попапа. */
export interface DictionaryRowProps {
    item: VocabularyListItem;
    canEdit: boolean;
    canDelete: boolean;
    canReview: boolean;
    onOpen: () => void;
    onEdit: () => void;
    onStatistics: () => void;
    onReview: () => void;
    onDelete: () => void;
    /** Callback-ref кнопки удаления — якорь попапа подтверждения (Map по id словаря). */
    deleteBtnRef: (el: HTMLButtonElement | null) => void;
    /** Callback-ref кнопки проверки — якорь попапа-подсказки (Map по id словаря). */
    reviewBtnRef: (el: HTMLButtonElement | null) => void;
}

/** Пропсы строки таблицы ученика: словарь с числом слов и streak; «Пройти» (или «Продолжить») ведёт на onTrain, «Статистика» пока выключена. */
export interface DictionaryStudentRowProps {
    item: StudentVocabularyListItem;
    onTrain: () => void;
}

/** Состояние списка в каркасе таблицы: загрузка, ошибка и пустой список показываются вместо таблицы. */
export interface DictionaryTableState {
    isLoading: boolean;
    /** Текст ошибки загрузки или null. */
    error: string | null;
    /** Строк нет — после загрузки и без ошибки; в этом случае показывается emptyText. */
    isEmpty: boolean;
    /** Текст пустого состояния. */
    emptyText: string;
}

/** Пропсы каркаса таблицы списков словарей: заголовки, состояние и строки в children. */
export interface DictionaryTableLayoutProps {
    /** Заголовки колонок в порядке следования. */
    columns: ReadonlyArray<string>;
    state: DictionaryTableState;
    /** Строки tbody. */
    children: ReactNode;
}

/** Пропсы ячейки «название + чипы» — общей для строк учителя и ученика. */
export interface DictionaryTitleProps {
    title: string;
    /** Чипы под названием: курс, урок, «Индивидуальный». */
    chips: ReadonlyArray<string>;
}

/** Пропсы списка чипов: общие для ячейки названия и шапки отчёта (курс, урок, словарь). */
export interface DictionaryChipsProps {
    chips: ReadonlyArray<string>;
}

/** Пропсы ячейки действий строки — иконки-кнопки в ряд (общая для строк учителя и ученика). */
export interface DictionaryActionsProps {
    /** Иконки-кнопки действий. */
    children: ReactNode;
}

/** Пропсы поля «Курс» — селект фильтра списка (учителя и ученика). */
export interface DictionaryCourseFieldProps {
    options: ReadonlyArray<BaseSelectOption>;
    /** id выбранного курса; undefined — все курсы. */
    value: number | undefined;
    onChange: (courseId: number | undefined) => void;
}

/** Результат хука списка словарей учителя. */
export interface UseDictionariesPageResult {
    dictionaries: VocabularyListItem[];
    isLoading: boolean;
    /** Текст ошибки загрузки или null. */
    error: string | null;
}

/** Результат хука списка словарей ученика. */
export interface UseStudentDictionariesPageResult {
    dictionaries: StudentVocabularyListItem[];
    isLoading: boolean;
    /** Текст ошибки загрузки или null. */
    error: string | null;
}

/** Результат общего хука запроса списка: элементы и состояние загрузки. */
export interface UseDictionaryListQueryResult<T> {
    items: T[];
    isLoading: boolean;
    /** Текст ошибки загрузки или null. */
    error: string | null;
}

/** Результат хука опций селекта «Курс» (из каталога). */
export interface UseDictionaryCourseOptionsResult {
    options: ReadonlyArray<BaseSelectOption>;
}

/** Результат хука фильтров страницы учителя: фильтры живут в URL роута /courses/dictionaries. */
export interface UseDictionaryListFiltersResult {
    filters: VocabularyListQuery;
    /** Записать часть фильтров в URL (undefined сбрасывает параметр). */
    updateFilters: (patch: VocabularyListQuery) => void;
}

/** Результат хука фильтров страницы ученика: фильтры живут в URL роута /reports/dictionaries. */
export interface UseStudentDictionaryListFiltersResult {
    filters: StudentVocabularyListQuery;
    /** Записать часть фильтров в URL (undefined сбрасывает параметр). */
    updateFilters: (patch: StudentVocabularyListQuery) => void;
}
