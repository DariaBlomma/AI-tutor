import type { ReportsProgressBarProps } from '@/reports/types/ui';
import styles from './ReportsProgressBar.module.scss';

export function ReportsProgressBar({ completed, total }: ReportsProgressBarProps) {
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

    return (
        <div className={styles.progressBar}>
            <div className={styles.track}>
                <div
                    className={styles.fill}
                    style={{ width: `${percentage}%` }}
                />
            </div>
            <span className={styles.label}>
                {completed} / {total}
            </span>
        </div>
    );
}
