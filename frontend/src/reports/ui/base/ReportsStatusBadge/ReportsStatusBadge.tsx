import { UITASK_STATUS_LABELS } from '@/task/types/ui';
import type { ReportsStatusBadgeProps } from '@/reports/types/ui';
import styles from './ReportsStatusBadge.module.scss';

export function ReportsStatusBadge({ type, children }: ReportsStatusBadgeProps) {
    return (
        <span className={`${styles.badge} ${styles[type]}`}>
            {children ?? UITASK_STATUS_LABELS[type]}
        </span>
    );
}
