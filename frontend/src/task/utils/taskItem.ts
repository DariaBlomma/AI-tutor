import type { TaskItemDraft } from '@/task/types';

// Единый источник id для черновиков пунктов в конструкторе задания.
// Положительные id — новые пункты; предзаполненные (гидратация) идут с отрицательными.
let nextItemId = 1;

/** Пустой пункт конструктора: поля чужих типов не заводим. */
export function createEmptyItem(): TaskItemDraft {
    return {
        id: nextItemId++,
        prompt: '',
        answer: '',
        base: '',
        options: '',
        explanation: '',
    };
}

/** N пустых пунктов (экзамен per_item: фиксированный состав по format_rules.items.count). */
export function createEmptyItems(count: number): TaskItemDraft[] {
    return Array.from({ length: Math.max(0, count) }, () => createEmptyItem());
}
