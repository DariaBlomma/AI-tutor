import type { TenseCellPosition } from '@/grammar/types';

// Чистая проверка упражнения «распредели предложения по ячейкам таблицы».

/** Для каждого предложения — попало ли оно в правильную ячейку.
 *  Неразмещённое предложение считается неверным. */
export function checkTenseExercise(
    placement: Record<string, TenseCellPosition>,
    answers: Record<string, TenseCellPosition>,
): Record<string, boolean> {
    return Object.fromEntries(
        Object.entries(answers).map(([id, answer]) => {
            const placed = placement[id];
            return [id, !!placed && placed.axis === answer.axis && placed.aspect === answer.aspect];
        }),
    );
}
