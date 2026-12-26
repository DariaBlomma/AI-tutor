import type { ReportsAssignmentDateProps } from '@/reports/types/ui';
import styles from './ReportsAssignmentDate.module.scss';

/** Единственная дата карточки назначения (выбирается по статусу, см. resolveAssignmentDate). */
export function ReportsAssignmentDate({ date }: ReportsAssignmentDateProps) {
    if (!date) return null;

    return <div className={styles.date}>{date}</div>;
}
