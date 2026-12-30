import type { LessonEditorAddButtonProps } from '@/lesson/types';

import styles from './LessonEditorAddButton.module.scss';

// Кнопка добавления строки/элемента в редакторе секции урока. Без логики.
export function LessonEditorAddButton({ children, onClick }: LessonEditorAddButtonProps) {
    return (
        <button type="button" className={styles.add} onClick={onClick}>
            {children}
        </button>
    );
}
