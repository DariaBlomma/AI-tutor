import type { TaskMechanic } from '@/task/types';

export * from './exam-instructions';

// Максимумы, зеркалящие валидацию бэка (TaskCreateRequest / TaskContentValidator).
export const TASK_NAME_MAX_LENGTH = 200;
export const INSTRUCTION_MAX_LENGTH = 1000; // tasks.instruction @Size(max=1000)
export const ANSWER_MAX_LENGTH = 200;
export const REF_NAME_MAX_LENGTH = 100; // topics/task-types name @Size(max=100)

// Маркер пропуска в prompt для WORD_FORMATION/GAP_FILL.
export const GAP_MARK = '___';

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

/** Механики, для которых бэк требует tasks.context с текстом (validateContext). */
export const TEXT_REQUIRED_MECHANICS: TaskMechanic[] = ['TFNS', 'MATCHING'];

export function isTextRequiredMechanic(mechanic: TaskMechanic): boolean {
    return TEXT_REQUIRED_MECHANICS.includes(mechanic);
}

// Варианты правильного ответа TFNS (бэк принимает только их в correctAnswer).
export const TFNS_ANSWERS = ['TRUE', 'FALSE', 'NOT STATED'] as const;

// Чипы TFNS — единый набор для формы учителя и экрана ученика (обычная и экзамен-механика):
// value — канонический ответ (TFNS_ANSWERS), label — «цифра — значение» («1 — True»).
export const TFNS_CHIP_OPTIONS: ReadonlyArray<{ value: (typeof TFNS_ANSWERS)[number]; label: string }> = [
    { value: 'TRUE', label: '1 — True' },
    { value: 'FALSE', label: '2 — False' },
    { value: 'NOT STATED', label: '3 — Not stated' },
];
