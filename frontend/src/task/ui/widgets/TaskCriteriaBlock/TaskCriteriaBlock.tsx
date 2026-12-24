import { BaseRichTextViewer } from '@/shared/ui-kit/BaseRichTextViewer/BaseRichTextViewer.tsx';
import { isRichTextBlank } from '@/shared/utils';
import type { TaskCriteriaBlockProps } from '@/task/types';
import styles from './TaskCriteriaBlock.module.scss';

// Критерии оценки экзамен-механики (exam_mechanics.criteria, HTML из rich-редактора) для
// просмотра: форматированный текст на полупрозрачной подложке. Единый блок для всех экранов:
// страница проверки учителя, просмотр задания, отчёт учителю и результат ученику.
// Пустые критерии (механика без criteria) не рендерятся.
export function TaskCriteriaBlock({ criteria, className }: TaskCriteriaBlockProps) {
    if (!criteria || isRichTextBlank(criteria)) return null;

    return (
        <div className={`${styles.block} ${className ?? ''}`}>
            <div className={styles.label}>Критерии оценки</div>
            <BaseRichTextViewer value={criteria} />
        </div>
    );
}
