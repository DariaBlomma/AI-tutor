import type { BaseSegmentedOption } from '@/shared/ui-kit/BaseSegmentedControl/types';
import { VocabularyScope } from '@/dictionary/types';

/** Значение фильтра «Все» в переключателе: пустая строка = ничего не выбрано (как в селектах). */
export const VOCABULARY_SCOPE_FILTER_ALL = '';

/** Подписи охвата в фильтре списка — множественным числом, как называется сам список. */
export const VOCABULARY_SCOPE_LABELS: Record<VocabularyScope, string> = {
    [VocabularyScope.SHARED]: 'Общие',
    [VocabularyScope.INDIVIDUAL]: 'Индивидуальные',
};

/** Опции переключателя фильтра: «Все» + значения охвата в порядке enum. */
export const VOCABULARY_SCOPE_FILTER_OPTIONS: ReadonlyArray<BaseSegmentedOption> = [
    { value: VOCABULARY_SCOPE_FILTER_ALL, label: 'Все' },
    ...Object.values(VocabularyScope).map((scope) => ({ value: scope, label: VOCABULARY_SCOPE_LABELS[scope] })),
];

/** Чип индивидуального словаря в списке; у общего вместо него — чипы курса и урока. */
export const INDIVIDUAL_DICTIONARY_CHIP = 'Индивидуальный';

/** Значение фильтра охвата по значению переключателя: «Все» → undefined (параметр не задан). */
export function toScopeFilter(value: string): VocabularyScope | undefined {
    return Object.values(VocabularyScope).find((scope) => scope === value);
}

/**
 * Разбор параметра ?scope= из URL (validateSearch роута /courses/dictionaries):
 * только значение enum, во всех остальных случаях — undefined (фильтр сброшен).
 */
export function parseVocabularyScopeSearchParam(value: unknown): VocabularyScope | undefined {
    return typeof value === 'string' ? toScopeFilter(value) : undefined;
}
