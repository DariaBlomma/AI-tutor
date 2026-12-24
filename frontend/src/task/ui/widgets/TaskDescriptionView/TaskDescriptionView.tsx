import { BaseRichTextViewer } from '@/shared/ui-kit/BaseRichTextViewer/BaseRichTextViewer.tsx';
import { isRichTextBlank } from '@/shared/utils';
import type { TaskDescriptionViewProps } from '@/task/types';
import styles from './TaskDescriptionView.module.scss';

// Описание задания устного монолога (tasks.context.description) для просмотра: форматированный
// rich-текст без редактирования. Общая для экрана ученика, страницы проверки и отчёта.
export function TaskDescriptionView({ description, className }: TaskDescriptionViewProps) {
    if (!description || isRichTextBlank(description)) return null;

    return (
        <div className={className}>
            <div className={styles.label}>Задание</div>
            <BaseRichTextViewer value={description} />
        </div>
    );
}
