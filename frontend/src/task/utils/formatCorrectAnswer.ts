import type { TaskItemResponseDto, TaskMechanic } from '@/task/types';
import { parseMatchingData } from './parseTaskContent';

/**
 * Человекочитаемый правильный ответ пункта задания.
 * У MATCHING эталон хранится в data.correctAnswer (колонка correctAnswer = NULL).
 */
export function formatCorrectAnswer(mechanic: TaskMechanic, item: TaskItemResponseDto): string {
    if (item.correctAnswer) return item.correctAnswer;
    if (mechanic === 'MATCHING') {
        const data = parseMatchingData(item.data);
        if (data?.correctAnswer) return data.correctAnswer;
    }
    return '—';
}
