import type { ItemType, TaskItemDraft } from '@/task/types';

// Единый источник id для черновиков пунктов в конструкторе задания.
// Положительные id — новые пункты; предзаполненные (гидратация) идут с отрицательными.
let nextItemId = 1;

/** Пустой пункт под выбранную механику: поля чужих типов не заводим. */
export function createEmptyItem(itemType: ItemType): TaskItemDraft {
    return {
        id: nextItemId++,
        itemType,
        prompt: '',
        answer: '',
        base: '',
        options: '',
        leftLabel: '',
        rightLabel: '',
        explanation: '',
    };
}

/** N пустых пунктов одной механики (экзамен per_item: фиксированный состав по format_rules.items.count). */
export function createEmptyItems(itemType: ItemType, count: number): TaskItemDraft[] {
    return Array.from({ length: Math.max(0, count) }, () => createEmptyItem(itemType));
}
