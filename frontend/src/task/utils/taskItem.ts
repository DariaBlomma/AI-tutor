import type { TaskMechanic, TaskItemDraft } from '@/task/types';

// Единый источник id для черновиков пунктов в конструкторе задания.
// Положительные id — новые пункты; предзаполненные (гидратация) идут с отрицательными.
let nextItemId = 1;

/** Пустой пункт под выбранную механику: поля чужих типов не заводим. */
export function createEmptyItem(_mechanic: TaskMechanic): TaskItemDraft {
    return {
        id: nextItemId++,
        prompt: '',
        answer: '',
        base: '',
        options: '',
        explanation: '',
    };
}

/** N пустых пунктов одной механики (экзамен per_item: фиксированный состав по format_rules.items.count). */
export function createEmptyItems(_mechanic: TaskMechanic, count: number): TaskItemDraft[] {
    return Array.from({ length: Math.max(0, count) }, () => createEmptyItem(_mechanic));
}
