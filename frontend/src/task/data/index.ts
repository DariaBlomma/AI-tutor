import type { ItemTypeInfo, ItemType } from '@/task/types';

export * from './exam-instructions';

// Максимумы, зеркалящие валидацию бэка (TaskCreateRequest / TaskContentValidator).
export const TASK_NAME_MAX_LENGTH = 200;
export const INSTRUCTION_MAX_LENGTH = 1000; // tasks.instruction @Size(max=1000)
export const ANSWER_MAX_LENGTH = 200;
export const REF_NAME_MAX_LENGTH = 100; // topics/task-types name @Size(max=100)

// Маркер пропуска в prompt для WORD_FORMATION/GAP_FILL.
export const GAP_MARK = '___';

// Механики пунктов — enum ItemType бэка (TaskContentValidator).
// Единый источник человекочитаемых подписей — ITEM_TYPE_LABELS (конструктор, фильтры банка,
// чипы и отчёты). Gap fill / Matching — устоявшиеся термины, не переводим.
export const ITEM_TYPE_LABELS: Record<ItemType, string> = {
    WORD_FORMATION: 'Словообразование',
    GAP_FILL: 'Gap fill',
    TFNS: 'True / False / Not stated',
    MATCHING: 'Matching',
    // CHOICE_SEQUENCE — механика аудирования ОГЭ (последовательность из цифр); не входит
    // в обычный селект типа задания (ITEM_TYPE_ORDER), используется только экзамен-механиками.
    CHOICE_SEQUENCE: 'Выбор из вариантов',
};

const ITEM_TYPE_ORDER: ItemType[] = ['WORD_FORMATION', 'GAP_FILL', 'TFNS', 'MATCHING'];

/** Опции селекта механики в конструкторе: «КЛЮЧ — подпись». */
export const ITEM_TYPES: ItemTypeInfo[] = ITEM_TYPE_ORDER.map((value) => ({
    value,
    label: `${value} — ${ITEM_TYPE_LABELS[value]}`,
}));

/** Опции механики для фильтров банка (только человекочитаемая подпись). */
export const ITEM_TYPE_OPTIONS: ItemTypeInfo[] = ITEM_TYPE_ORDER.map((value) => ({
    value,
    label: ITEM_TYPE_LABELS[value],
}));

/** Подписи механик для чипов (единый человекочитаемый набор). */
export const MECHANIC_CHIP_LABELS: Record<ItemType, string> = ITEM_TYPE_LABELS;

/** Типы, для которых бэк требует tasks.context с текстом (validateContext). */
export const TEXT_REQUIRED_ITEM_TYPES: ItemType[] = ['TFNS', 'MATCHING'];

export function isTextRequiredItem(itemType: ItemType): boolean {
    return TEXT_REQUIRED_ITEM_TYPES.includes(itemType);
}

// Варианты правильного ответа TFNS (бэк принимает только их в correctAnswer).
export const TFNS_ANSWERS = ['TRUE', 'FALSE', 'NOT STATED'] as const;
