import type { TaskItemResponseDto, TaskMechanic } from '@/task/types';
import { isManualReviewMechanic } from '@/task/utils';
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
    /** Механика задания (на уровне Task) — определяет набор полей карточки. */
    mechanic: TaskMechanic;
    showAnswers: boolean;
}

export function TaskDetailItem({ item, mechanic, showAnswers }: TaskDetailItemProps) {
    const word = parseWordFormationContent(item.data);
    const gap = parseGapFillContent(item.data);
    const matching = parseMatchingData(item.data);
    const explanation = parseExplanation(item.data);

    return (
        <li className={styles.item}>
            <div className={styles.itemHeader}>Пункт {item.position + 1}</div>

            {item.prompt && <p className={styles.itemPrompt}>{item.prompt}</p>}

            {mechanic === 'WORD_FORMATION' && word?.base && (
                <p className={styles.itemMeta}>
                    База: <strong>{word.base}</strong>
                </p>
            )}
            {mechanic === 'GAP_FILL' && gap?.options?.length ? (
                <p className={styles.itemMeta}>Опции: {gap.options.join(', ')}</p>
            ) : null}
            {mechanic === 'MATCHING' && matching?.text && (
                <p className={styles.itemMeta}>{matching.text}</p>
            )}

            {/* У механик ручной проверки эталона нет (ученик отвечает вне сайта) — строку «Ответ» не показываем. */}
            {showAnswers && !isManualReviewMechanic(mechanic) && (
                <p className={styles.itemAnswer}>
                    Ответ: <strong>{formatCorrectAnswer(mechanic, item)}</strong>
                </p>
            )}
            {explanation && <p className={styles.itemExplanation}>Пояснение: {explanation}</p>}
        </li>
    );
}
