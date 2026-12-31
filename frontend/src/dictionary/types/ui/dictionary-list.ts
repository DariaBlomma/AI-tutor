// Страница «Словари» (учитель): пропсы списка, фильтров, таблицы и строки, результат хука фильтров.
import type { SectionTabItem } from '@/shared/widgets/SectionTabs/types';
import type { VocabularyListItem, VocabularyListQuery } from '@/dictionary/types/models';

/** Пропсы страницы «Словари»; табы — вторичное меню раздела. */
export interface DictionaryListViewProps {
    tabs?: ReadonlyArray<SectionTabItem>;
}

/** Пропсы фильтров списка: текущие значения и запись нового набора (частично). */
export interface DictionaryFiltersProps {
    filters: VocabularyListQuery;
    onChange: (patch: VocabularyListQuery) => void;
}

/** Пропсы таблицы: фильтры — конфигурация запроса. */
export interface DictionaryTableProps {
    filters: VocabularyListQuery;
}

/** Пропсы строки таблицы: правка (карандаш) доступна, когда canEdit, и ведёт на onEdit. */
export interface DictionaryRowProps {
    item: VocabularyListItem;
    canEdit: boolean;
    onEdit: () => void;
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
    /** Записать часть фильтров в URL (undefined сбрасывает параметр). */
    updateFilters: (patch: VocabularyListQuery) => void;
}
