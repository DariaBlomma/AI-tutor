// Страница «История и статистика словаря» у учителя: пропсы вьюхи, фильтра, таблицы и результаты хуков.
import type { BaseSelectOption } from '@/shared/ui-kit/BaseSelectSingle/types';
import type { VocabularyStatistics } from '@/dictionary/types/models';

/** Пропсы страницы истории и статистики словаря (id — параметр роута). */
export interface DictionaryStatisticsViewProps {
    dictionaryId: number;
}

/** Пропсы фильтра ученика страницы статистики: опции — ученики словаря с историей тренировок. */
export interface DictionaryStatisticsFiltersProps {
    studentId: number | undefined;
    options: ReadonlyArray<BaseSelectOption>;
    onChange: (studentId: number | undefined) => void;
}

/** Пропсы таблицы статистики: данные страницы (месяцы уже отфильтрованы на бэке). */
export interface DictionaryStatisticsTableProps {
    statistics: VocabularyStatistics;
}

/** Результат хука страницы статистики: данные словаря или null, состояние и повтор запроса. */
export interface UseVocabularyStatisticsPageResult {
    statistics: VocabularyStatistics | null;
    isLoading: boolean;
    /** Текст ошибки загрузки или null. */
    error: string | null;
    /** Повторить запрос после ошибки. */
    reload: () => void;
}

/** Результат хука фильтра страницы статистики: фильтр живёт в URL роута (?studentId=). */
export interface UseDictionaryStatisticsFiltersResult {
    studentId: number | undefined;
    /** Записать фильтр (undefined сбрасывает параметр). */
    updateFilters: (studentId: number | undefined) => void;
}
