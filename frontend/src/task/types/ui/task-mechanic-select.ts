import type { TaskMechanics } from '@/task/types';

export interface TaskMechanicSelectProps {
    value: TaskMechanics;
    onChange: (mechanics: TaskMechanics) => void;
    /** Режим редактирования: механика задания фиксируется (задаётся при создании). */
    disabled?: boolean;
    /** Видимый лейбл над полем. */
    label?: string;
    /** Показывать красную звёздочку перед лейблом. */
    isRequired?: boolean;
}
