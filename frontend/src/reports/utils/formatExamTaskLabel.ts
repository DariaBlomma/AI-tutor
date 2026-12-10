/**
 * Подпись задания ЕГЭ для колонки «№ ЕГЭ»: «1 - Аудирование».
 * Дублирующий номер в начале названия («1. Аудирование») убирается.
 */
export function formatExamTaskLabel(examTaskNumber: string, examTaskName: string): string {
    const name = examTaskName.replace(/^\d+[.)-]?\s*/, '');
    return `${examTaskNumber} - ${name}`;
}
