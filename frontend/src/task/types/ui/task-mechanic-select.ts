import type { TaskMechanic } from '@/task/types/models';

/** Метаданные механики задания для селекта. */
export interface TaskMechanicInfo {
    value: TaskMechanic;
    label: string;
}

export interface TaskMechanicSelectProps {
    value: TaskMechanic;
    onChange: (mechanic: TaskMechanic) => void;
    /** Режим редактирования: механика задания фиксируется (задаётся при создании). */
    disabled?: boolean;
    /** Видимый лейбл над полем. */
    label?: string;
    /** Показывать красную звёздочку перед лейблом. */
    isRequired?: boolean;
}
