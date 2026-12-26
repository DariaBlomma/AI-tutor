// Варианты правильного ответа TFNS (бэк принимает только их в correctAnswer).
export const TFNS_ANSWERS = ['TRUE', 'FALSE', 'NOT STATED'] as const;

// Чипы TFNS — единый набор для формы учителя и экрана ученика (обычная и экзамен-механика):
// value — канонический ответ (TFNS_ANSWERS), label — «цифра — значение» («1 — True»).
export const TFNS_CHIP_OPTIONS: ReadonlyArray<{ value: (typeof TFNS_ANSWERS)[number]; label: string }> = [
    { value: 'TRUE', label: '1 — True' },
    { value: 'FALSE', label: '2 — False' },
    { value: 'NOT STATED', label: '3 — Not stated' },
];
