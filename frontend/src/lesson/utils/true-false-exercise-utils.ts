import type { ListeningAnswer } from '@/lesson/types';

// Чистая проверка упражнения Listening «распредели утверждения по колонкам True/False».

/** Для каждого утверждения — верно ли распределено по колонке.
 *  Неразмещённое утверждение считается неверным. */
export function checkTrueFalseExercise(
    placement: Record<string, boolean>,
    answers: Record<string, ListeningAnswer>,
): Record<string, boolean> {
    return Object.fromEntries(
        Object.entries(answers).map(([id, answer]) => [id, placement[id] === answer.isTrue]),
    );
}
