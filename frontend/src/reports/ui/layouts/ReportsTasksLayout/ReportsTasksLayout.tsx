import type { ReportsTasksLayoutProps } from '@/reports/types/ui';
import styles from './ReportsTasksLayout.module.scss';

/** Общий шаблон страницы списка назначений: контейнер + опциональный заголовок + контент. */
export function ReportsTasksLayout({ title, children }: ReportsTasksLayoutProps) {
    return (
        <div className={styles.container}>
            {title !== undefined && (
                <div className={styles.header}>
                    <h1>{title}</h1>
                </div>
            )}
            {children}
        </div>
    );
}
