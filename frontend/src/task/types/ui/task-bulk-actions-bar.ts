/** Действие, открываемое кнопками bulk-панели банка заданий (TaskBulkActionsBar). */
export type TasksBulkAction = 'to-course' | 'assign';

export interface TaskBulkActionsBarProps {
    selectedCount: number;
    onAction: (action: TasksBulkAction) => void;
    onClose: () => void;
}
