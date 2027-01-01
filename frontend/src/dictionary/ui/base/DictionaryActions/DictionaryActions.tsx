import type { DictionaryActionsProps } from '@/dictionary/types';

import styles from './DictionaryActions.module.scss';

// Ячейка действий строки списка словарей (учителя и ученика): иконки-кнопки в ряд.
export function DictionaryActions({ children }: DictionaryActionsProps) {
    return <div className={styles.actions}>{children}</div>;
}
