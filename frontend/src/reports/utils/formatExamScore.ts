/**
 * Балл попытки/максимальный балл в таблице экзамена — целое число без дробной части («2»).
 */
export function formatExamScore(score: number): string {
    return String(score);
}

/**
 * Средний балл за месяц и «Итого за месяц» — всегда один знак после запятой («5.0», «1.5»).
 */
export function formatExamAverage(score: number): string {
    return score.toFixed(1);
}
