import type { BaseSegmentedOption } from '@/shared/ui-kit/BaseSegmentedControl/types';
import { VocabularyScope } from '@/dictionary/types';

/** Значение фильтра «Все» в переключателе: пустая строка = ничего не выбрано (как в селектах). */
export const VOCABULARY_SCOPE_FILTER_ALL = '';

/** Подписи охвата в фильтре списка — множественным числом, как называется сам список. */
export const VOCABULARY_SCOPE_LABELS: Record<VocabularyScope, string> = {
    [VocabularyScope.SHARED]: 'Общие',
    [VocabularyScope.INDIVIDUAL]: 'Индивидуальные',
};

/** Подписи типа словаря в форме — единственным числом, про один словарь. */
export const VOCABULARY_SCOPE_FORM_LABELS: Record<VocabularyScope, string> = {
    [VocabularyScope.SHARED]: 'Общий',
    [VocabularyScope.INDIVIDUAL]: 'Индивидуальный',
};

/** Опции переключателя фильтра списка: «Все» + значения охвата в порядке enum. */
export const VOCABULARY_SCOPE_FILTER_OPTIONS: ReadonlyArray<BaseSegmentedOption> = [
    { value: VOCABULARY_SCOPE_FILTER_ALL, label: 'Все' },
    ...Object.values(VocabularyScope).map((scope) => ({ value: scope, label: VOCABULARY_SCOPE_LABELS[scope] })),
];

/** Опции переключателя типа в форме — в порядке enum. */
export const VOCABULARY_SCOPE_FORM_OPTIONS: ReadonlyArray<BaseSegmentedOption<VocabularyScope>> = Object.values(
    VocabularyScope,
).map((scope) => ({ value: scope, label: VOCABULARY_SCOPE_FORM_LABELS[scope] }));

/** Чип индивидуального словаря в списке; ему вслед идут чипы курса и урока, как у любого словаря. */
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
