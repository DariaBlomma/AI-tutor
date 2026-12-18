import type { TaskMechanic } from '@/task/types';

export interface TaskMechanicSelectProps {
    value: TaskMechanic;
    onChange: (mechanics: TaskMechanic) => void;
    /** Режим редактирования: механика задания фиксируется (задаётся при создании). */
    disabled?: boolean;
    /** Видимый лейбл над полем. */
    label?: string;
    /** Показывать красную звёздочку перед лейблом. */
    isRequired?: boolean;
}
