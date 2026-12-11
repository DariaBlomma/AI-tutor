import { BaseSelectSingle } from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle';
import { TASK_MECHANICS_OPTIONS } from '@/task/data';
import type { TaskMechanics } from '@/task/types';
import type { TaskMechanicSelectProps } from '@/task/types/ui';

// Выбор механики задания (enum TaskMechanics бэка) до конструктора пунктов:
// механика определяет набор полей карточки пункта и необходимость текста-материала.
export function TaskMechanicSelect({ value, onChange, disabled = false, label, isRequired }: TaskMechanicSelectProps) {
    return (
        <BaseSelectSingle<TaskMechanics>
            options={TASK_MECHANICS_OPTIONS}
            value={value}
            onChange={onChange}
            isDisabled={disabled}
            label={label}
            isRequired={isRequired}
        />
    );
}
