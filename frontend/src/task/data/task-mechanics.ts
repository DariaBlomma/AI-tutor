import type { TaskMechanic } from '@/task/types';

// Механики заданий — enum TaskMechanic бэка (TaskContentValidator).
// Единый источник человекочитаемых подписей — TASK_MECHANICS_LABELS (конструктор, фильтры банка,
// чипы и отчёты). Gap fill / Matching — устоявшиеся термины, не переводим.
export const TASK_MECHANICS_LABELS: Record<TaskMechanic, string> = {
    WORD_FORMATION: 'Словообразование',
    GAP_FILL: 'Gap fill',
    TFNS: 'True / False / Not stated',
    MATCHING: 'Matching',
    SPEAKING_QUESTIONS: 'Задать вопросы',
    SPEAKING_INTERVIEW: 'Интервью',
    SPEAKING_MONOLOGUE: 'Монолог',
    READING_ALOUD: 'Чтение вслух',
    PERSONAL_LETTER: 'Личное письмо',
    ESSAY: 'Эссе',
};

// Обычные MATCHING и устные механики (SPEAKING_*) не реализованы вне экзамена —
// доступны только через экзамен-механики.
const TASK_MECHANICS_ORDER: TaskMechanic[] = ['WORD_FORMATION', 'GAP_FILL', 'TFNS'];

/** Опции селекта механики в конструкторе: «КЛЮЧ — подпись». */
export const TASK_MECHANICS_OPTIONS: Array<{ value: TaskMechanic; label: string }> = TASK_MECHANICS_ORDER.map((value) => ({
    value,
    label: `${value} — ${TASK_MECHANICS_LABELS[value]}`,
}));

/** Опции механики для фильтров банка (только человекочитаемая подпись). */
export const TASK_MECHANICS_FILTER_OPTIONS: Array<{ value: TaskMechanic; label: string }> = TASK_MECHANICS_ORDER.map((value) => ({
    value,
    label: TASK_MECHANICS_LABELS[value],
}));

/** Подписи механик для чипов (единый человекочитаемый набор). */
export const TASK_MECHANICS_CHIP_LABELS: Record<TaskMechanic, string> = TASK_MECHANICS_LABELS;
