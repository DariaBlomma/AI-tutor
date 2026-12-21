import { BaseRichTextViewer } from '@/shared/ui-kit/BaseRichTextViewer/BaseRichTextViewer.tsx';
import { isRichTextBlank } from '@/shared/utils';
import type { TaskTranscriptProps } from '@/task/types';
import styles from './TaskTranscript.module.scss';

// Расшифровка записи аудирования (tasks.context.transcript) для просмотра: форматированный
// текст без редактирования. Общая для просмотра задания и отчёта по выполненной работе.
export function TaskTranscript({ transcript, className }: TaskTranscriptProps) {
    if (!transcript || isRichTextBlank(transcript)) return null;

    return (
        <div className={className}>
            <div className={styles.label}>Расшифровка записи</div>
            <BaseRichTextViewer value={transcript} />
        </div>
    );
}
