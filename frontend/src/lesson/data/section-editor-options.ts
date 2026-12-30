// Опции селектов редакторов секций урока (зеркала enum'ов; подписи редактора — на русском).

import { GapKind } from '@/grammar/types';

/** Тип пропуска в gap-тексте. */
export const GAP_KIND_OPTIONS: ReadonlyArray<{ value: GapKind; label: string }> = [
    { value: GapKind.VERB, label: 'Грамматический (VERB)' },
    { value: GapKind.BANK, label: 'Лексический (BANK — нужен банк слов перед секцией)' },
];

/** Правильный ответ True/False. */
export const TRUE_FALSE_ANSWER_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
    { value: 'true', label: 'True' },
    { value: 'false', label: 'False' },
];
