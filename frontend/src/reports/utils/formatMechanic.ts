import { TASK_MECHANICS_LABELS } from '@/task/data';
import type { TaskMechanics } from '@/task/types';

/**
 * Человекочитаемая подпись механики по ключу (enum TaskMechanics).
 * Для неизвестного ключа — сам ключ, для пустого — «—».
 */
export function formatMechanic(mechanic: string | null): string {
    if (!mechanic) return '—';
    return TASK_MECHANICS_LABELS[mechanic as TaskMechanics] ?? mechanic;
}
