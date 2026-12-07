import type { TaskItemResponseDto } from '@/task/types';
import {
    parseWordFormationContent,
    parseGapFillContent,
    parseMatchingData,
    parseExplanation,
} from '@/task/utils/parseTaskContent';
import { formatCorrectAnswer } from '@/task/utils/formatCorrectAnswer';
import styles from './TaskDetailItem.module.scss';

interface TaskDetailItemProps {
    item: TaskItemResponseDto;
    showAnswers: boolean;
}

export function TaskDetailItem({ item, showAnswers }: TaskDetailItemProps) {
    const word = parseWordFormationContent(item.data);
    const gap = parseGapFillContent(item.data);
    const matching = parseMatchingData(item.data);
    const explanation = parseExplanation(item.data);

    return (
        <li className={styles.item}>
            <div className={styles.itemHeader}>Пункт {item.position + 1}</div>

            {item.prompt && <p className={styles.itemPrompt}>{item.prompt}</p>}

            {item.itemType === 'WORD_FORMATION' && word?.base && (
                <p className={styles.itemMeta}>
                    База: <strong>{word.base}</strong>
                </p>
            )}
            {item.itemType === 'GAP_FILL' && gap?.options?.length ? (
                <p className={styles.itemMeta}>Опции: {gap.options.join(', ')}</p>
            ) : null}
            {item.itemType === 'MATCHING' && matching?.text && (
                <p className={styles.itemMeta}>{matching.text}</p>
            )}

            {showAnswers && (
                <p className={styles.itemAnswer}>
                    Ответ: <strong>{formatCorrectAnswer(item)}</strong>
                </p>
            )}
            {explanation && <p className={styles.itemExplanation}>Пояснение: {explanation}</p>}
        </li>
    );
}
