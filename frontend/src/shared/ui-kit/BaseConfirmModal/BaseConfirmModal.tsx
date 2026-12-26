import { BaseModal } from '@/shared/ui-kit/BaseModal/BaseModal.tsx';
import type { BaseConfirmModalProps } from './types';
import styles from './BaseConfirmModal.module.scss';

// Универсальное подтверждение действия на BaseModal: вопрос и две кнопки.
// Состояние открытости и решение — у родителя; Escape и клик по оверлею считаются отменой.
export function BaseConfirmModal({
    open,
    title,
    text,
    confirmLabel,
    cancelLabel,
    onConfirm,
    onCancel,
}: BaseConfirmModalProps) {
    if (!open) return null;

    return (
        <BaseModal
            open
            onClose={onCancel}
            title={title}
            content={<p className={styles.text}>{text}</p>}
            footer={
                <div className={styles.buttons}>
                    <button type="button" className={styles.cancelBtn} onClick={onCancel}>
                        {cancelLabel}
                    </button>
                    <button type="button" className={styles.confirmBtn} onClick={onConfirm}>
                        {confirmLabel}
                    </button>
                </div>
            }
        />
    );
}
