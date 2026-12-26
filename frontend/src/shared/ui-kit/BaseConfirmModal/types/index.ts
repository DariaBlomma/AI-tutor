export interface BaseConfirmModalProps {
    open: boolean;
    /** Заголовок — доступное имя диалога. */
    title: string;
    /** Пояснение, что именно будет потеряно или сделано. */
    text: string;
    confirmLabel: string;
    cancelLabel: string;
    onConfirm: () => void;
    /** Отмена: кнопка «остаться», Esc или клик по оверлею. */
    onCancel: () => void;
}
