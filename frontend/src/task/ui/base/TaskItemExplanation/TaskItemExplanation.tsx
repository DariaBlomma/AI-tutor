import type { TaskItemExplanationProps } from '@/task/types';
import { parseExplanation } from '@/task/utils/parseTaskContent';
import styles from './TaskItemExplanation.module.scss';

// Блок «Пояснение» к пункту задания (data.explanation). Подпись — в одном месте:
// используется и в банке заданий (TaskDetailItem), и в отчётах (ReportPositionItem).
export function TaskItemExplanation({ data }: TaskItemExplanationProps) {
    const explanation = parseExplanation(data);
    if (!explanation) return null;
    return (
        <div className={styles.explanation}>
            <span className={styles.explanationLabel}>Пояснение:</span> {explanation}
        </div>
    );
}
