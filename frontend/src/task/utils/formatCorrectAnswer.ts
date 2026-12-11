import type { TaskItemResponseDto, TaskMechanics } from '@/task/types';
import { parseMatchingData } from './parseTaskContent';

/**
 * Человекочитаемый правильный ответ пункта задания.
 * У MATCHING эталон хранится в data.correctAnswer (колонка correctAnswer = NULL).
 */
export function formatCorrectAnswer(mechanics: TaskMechanics, item: TaskItemResponseDto): string {
    if (item.correctAnswer) return item.correctAnswer;
    if (mechanics === 'MATCHING') {
        const data = parseMatchingData(item.data);
        if (data?.correctAnswer) return data.correctAnswer;
    }
    return '—';
}
