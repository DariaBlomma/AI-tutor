import type { ReportsAssignmentDateProps } from '@/reports/types/ui';
import styles from './ReportsAssignmentDate.module.scss';

/** Блок дат карточки назначения (дедлайн / дата выполнения / дата создания). */
export function ReportsAssignmentDate({
    deadline,
    statusType,
    completedAt,
    assignedAt,
    workStatus,
}: ReportsAssignmentDateProps) {
    return (
        <div className={styles.container}>
            <div className={styles.deadline}>{deadline}</div>

            {workStatus === 'COMPLETED' && completedAt && (
                <div className={styles.extraDate}>{completedAt}</div>
            )}

            {statusType === 'new' && assignedAt && (
                <div className={styles.extraDate}>{assignedAt}</div>
            )}
        </div>
    );
}
