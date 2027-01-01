import type { BaseSelectOption } from '@/shared/ui-kit/BaseSelectSingle/types';
import { VocabularyMode } from '@/dictionary/types';

/** Подписи вида словаря — селектор «Вид словаря» в форме. */
export const VOCABULARY_MODE_LABELS: Record<VocabularyMode, string> = {
    [VocabularyMode.NEW_WORDS]: 'Новые слова',
    [VocabularyMode.PRONUNCIATION]: 'Произношение',
};

/** Опции селектора вида в порядке enum. */
export const VOCABULARY_MODE_OPTIONS: ReadonlyArray<BaseSelectOption<VocabularyMode>> = Object.values(VocabularyMode)
    .map((mode) => ({ value: mode, label: VOCABULARY_MODE_LABELS[mode] }));

/**
 * Разбор параметра ?mode= из URL (validateSearch роутов списков): только значение enum,
 * во всех остальных случаях — undefined (фильтр сброшен).
 */
export function parseVocabularyModeSearchParam(value: unknown): VocabularyMode | undefined {
    return typeof value === 'string'
        ? Object.values(VocabularyMode).find((mode) => mode === value)
        : undefined;
}
