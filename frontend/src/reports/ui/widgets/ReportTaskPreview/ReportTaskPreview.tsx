import { parseTaskContext } from '@/task/utils/parseTaskContent';
import { TaskTranscript } from '@/task/ui/widgets/TaskTranscript/TaskTranscript.tsx';
import { BaseRichTextViewer } from '@/shared/ui-kit/BaseRichTextViewer/BaseRichTextViewer.tsx';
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
    // Rich-текст материала (tasks.context.text): у старых данных — чистый текст с \n,
    // viewer превращает его в абзацы на лету.
    const hasText = Boolean(context?.text) && !isRichTextBlank(context?.text ?? '');
    // Банк слов gap fill (tasks.context.wordBank) — общий список слов упражнения.
    const wordBank = context?.wordBank ?? [];

    // Пустую секцию не рендерим вовсе, а не прячем только контент внутри.
    if (!context || (!hasText && !wordBank.length && !hasTranscript)) {
        return null;
    }

    return (
        <section className={styles.section}>
            {/* Заголовок текста (context.title) не показываем — достаточно названия задания. */}
            {hasText && context.text && (
                <div className={styles.text}>
                    <BaseRichTextViewer value={context.text} />
                </div>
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
