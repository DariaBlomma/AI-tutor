/**
 * Валидация баллов в форме проверки устной работы: строго целое число 0..maxScore.
 * Верхняя граница повторяет проверку бэка (SpeakingReviewService.saveReview, максимум
 * из exam_mechanics.scoring.maxScore).
 */
export function validateSpeakingScore(input: string, maxScore: number | null): string | null {
    const trimmed = input.trim();
    if (!trimmed) return 'Выставьте баллы';
    const value = Number(trimmed);
    if (!Number.isInteger(value)) return 'Баллы — целое число от 0 до максимума задания';
    if (value < 0) return 'Баллы не могут быть меньше 0';
    if (maxScore != null && value > maxScore) {
        return `Баллы не могут быть больше максимума задания (${maxScore})`;
    }
    return null;
}
