import type { LessonEditorRowProps } from '@/lesson/types';

import styles from './LessonEditorRow.module.scss';

// Строка редактора секции урока: поля (children) + кнопка удаления строки.
// Общий каркас для всех редакторов секций конструктора; без логики.
export function LessonEditorRow({ children, onRemove, removeLabel = 'Удалить строку' }: LessonEditorRowProps) {
    return (
        <div className={styles.row}>
            <div className={styles.fields}>{children}</div>
            <button type="button" className={styles.remove} aria-label={removeLabel} onClick={onRemove}>
                ✕
            </button>
        </div>
    );
}
