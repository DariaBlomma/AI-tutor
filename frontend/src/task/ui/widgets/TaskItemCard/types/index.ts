import type { TaskItemDraft, TaskMechanics } from '@/task/types';

export interface TaskItemCardProps {
    item: TaskItemDraft;
    index: number;
    isFirst: boolean;
    isLast: boolean;
    /** Механика задания (на уровне Task) — определяет набор полей карточки. */
    mechanics: TaskMechanics;
    /** Текст ошибки валидации пункта (подсветка карточки), если есть. */
    error?: string;
    onChange: (id: number, patch: Partial<TaskItemDraft>) => void;
    onMoveUp: (index: number) => void;
    onMoveDown: (index: number) => void;
    onRemove: (index: number) => void;
    /** Блокировка правки пункта (текст/ответы), если задание уже назначено/решено учениками. */
    disabled?: boolean;
    /** Показывать кнопку удаления пункта (false — фиксированный состав, экзамен per_item). */
    removable?: boolean;
    /** Показывать кнопки перемещения пункта (false — порядок фиксирован). */
    reorderable?: boolean;
    /** Варианты чипов для TFNS. По умолчанию TRUE/FALSE/NOT STATED; для экзамена — 1/2/3. */
    tfnsOptions?: ReadonlyArray<{ value: string; label: string }>;
}
