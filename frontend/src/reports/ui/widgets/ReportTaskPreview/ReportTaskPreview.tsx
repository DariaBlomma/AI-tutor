import { parseTaskContext } from '@/task/utils/parseTaskContent';
import { TaskTranscript } from '@/task/ui/widgets/TaskTranscript/TaskTranscript.tsx';
import { isRichTextBlank } from '@/shared/utils';
import type { WorkReportDetailDto } from '@/reports/types';
import styles from './ReportTaskPreview.module.scss';

interface ReportTaskPreviewProps {
    report: WorkReportDetailDto;
}

export function ReportTaskPreview({ report }: ReportTaskPreviewProps) {
    const context = parseTaskContext(report.context);
    // Аудирование: материала-текста нет, показываем расшифровку записи.
    const hasTranscript = !isRichTextBlank(context?.transcript ?? '');
    // Банк слов gap fill (tasks.context.wordBank) — общий список слов упражнения.
    const wordBank = context?.wordBank ?? [];

    // Пустую секцию не рендерим вовсе, а не прячем только контент внутри.
    if (!context || (!(context.title || context.text || wordBank.length) && !hasTranscript)) {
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
            {wordBank.length > 0 && (
                <p className={styles.wordBank}>
                    Слова: {wordBank.join(', ')}
                </p>
            )}
            {hasTranscript && (
                <TaskTranscript transcript={context.transcript} className={styles.transcript} />
            )}
        </section>
    );
}
