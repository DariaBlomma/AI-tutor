import type { TaskItemResponseDto } from '@/task/types';
import { parseMatchingData } from './parseTaskContent';

/**
 * Человекочитаемый правильный ответ пункта задания.
 * У MATCHING эталон хранится в data.correctAnswer (колонка correctAnswer = NULL).
 */
export function formatCorrectAnswer(item: TaskItemResponseDto): string {
    if (item.correctAnswer) return item.correctAnswer;
    if (item.itemType === 'MATCHING') {
        const data = parseMatchingData(item.data);
        if (data?.correctAnswer) return data.correctAnswer;
    }
    return '—';
}
