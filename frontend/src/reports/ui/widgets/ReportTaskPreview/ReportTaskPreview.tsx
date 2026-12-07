import { parseTaskContext } from '@/task/utils/parseTaskContent';
import type { WorkReportDetailDto } from '@/reports/types';
import styles from './ReportTaskPreview.module.scss';

interface ReportTaskPreviewProps {
    report: WorkReportDetailDto;
}

export function ReportTaskPreview({ report }: ReportTaskPreviewProps) {
    const context = parseTaskContext(report.context);

    // Пустую секцию (например, у matching-аудирования нет title/text) не рендерим вовсе,
    // а не прячем только контент внутри.
    if (!context || !(context.title || context.text)) {
        return null;
    }

    return (
        <section className={styles.section}>
            {context.title && (
                <h2 className={styles.sectionTitle}>{context.title}</h2>
            )}
            {context.text && (
                <p className={styles.text}>{context.text}</p>
            )}
        </section>
    );
}
