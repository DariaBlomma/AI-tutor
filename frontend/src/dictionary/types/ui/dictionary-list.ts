// Страница «Словари» (учитель): пропсы списка, фильтров, таблицы и строки,
// режим колонки про учеников и результат хуков страницы.
import type { SectionTabItem } from '@/shared/widgets/SectionTabs/types';
import type { VocabularyListItem, VocabularyListQuery } from '@/dictionary/types/models';

/** Какая колонка про учеников показывается в таблице (см. getDictionaryStudentColumn). */
export enum DictionaryStudentColumn {
    /** «Назначено ученикам»: счётчик своих учеников — список общих без выбранного ученика. */
    ASSIGNED = 'ASSIGNED',
    /** «Ученик»: имя единственного ученика — всегда, где бывают индивидуальные словари. */
    STUDENT = 'STUDENT',
}

/** Пропсы страницы «Словари»; табы — вторичное меню раздела. */
export interface DictionaryListViewProps {
    tabs?: ReadonlyArray<SectionTabItem>;
}

/** Пропсы фильтров списка: текущие значения и запись нового набора (частично). */
export interface DictionaryFiltersProps {
    filters: VocabularyListQuery;
    onChange: (patch: VocabularyListQuery) => void;
}

/** Пропсы таблицы: фильтры — конфигурация запроса, studentColumn — какая колонка про учеников видна. */
export interface DictionaryTableProps {
    filters: VocabularyListQuery;
    studentColumn: DictionaryStudentColumn | null;
}

/** Пропсы строки таблицы. */
export interface DictionaryRowProps {
    item: VocabularyListItem;
    studentColumn: DictionaryStudentColumn | null;
}

/** Результат хука списка словарей. */
export interface UseDictionariesPageResult {
    dictionaries: VocabularyListItem[];
    isLoading: boolean;
    /** Текст ошибки загрузки или null. */
    error: string | null;
}

/** Результат хука фильтров страницы: фильтры живут в URL роута /courses/dictionaries. */
export interface UseDictionaryListFiltersResult {
    filters: VocabularyListQuery;
    /** Колонка про учеников, которая следует из фильтров. */
    studentColumn: DictionaryStudentColumn | null;
    /** Записать часть фильтров в URL (undefined сбрасывает параметр). */
    updateFilters: (patch: VocabularyListQuery) => void;
}
