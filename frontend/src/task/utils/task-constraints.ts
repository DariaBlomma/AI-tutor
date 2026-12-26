import { TEXT_REQUIRED_MECHANICS } from '@/task/data';
import type { TaskMechanic } from '@/task/types';

/** Нужна ли механике tasks.context с текстом (validateContext бэка). */
export function isTextRequiredMechanic(mechanic: TaskMechanic): boolean {
    return TEXT_REQUIRED_MECHANICS.includes(mechanic);
}
