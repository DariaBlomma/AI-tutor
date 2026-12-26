import type { WorkItemAnswerDto } from '@/reports/types';
import { parseMatchingData } from '@/task/utils/parseTaskContent';
import { TaskItemExplanation } from '@/task/ui/base/TaskItemExplanation/TaskItemExplanation.tsx';
import { IconCheck, IconCross } from '@/shared/icons';
import styles from './ReportPositionItem.module.scss';

interface ReportPositionItemProps {
    item: WorkItemAnswerDto;
}

export function ReportPositionItem({ item }: ReportPositionItemProps) {
    const isMatching = item.mechanic === 'MATCHING';
    // Утверждение matching: настоящий номер пункта + его текст (data.text); для остальных
    // форматов — «Пункт N» и prompt, как раньше.
    const statementText = isMatching ? parseMatchingData(item.data)?.text ?? null : null;

    if (isMatching) {
        // «Лишнее» утверждение: эталона нет (correctAnswer = null) — без вердикта и ответов.
        const isExtra = item.correctAnswer == null;
        const positionLabel = `Утверждение ${item.position + 1}`;

        return (
            <div className={styles.positionItem}>
                <div className={styles.positionHeader}>
                    <span className={styles.positionNum}>{positionLabel}</span>
                    {isExtra ? (
                        <span className={styles.extraBadge}>Лишнее</span>
                    ) : (
                        <span className={`${styles.status} ${item.correct ? styles.correct : styles.wrong}`}>
                            {item.correct ? <IconCheck /> : <IconCross />}
                        </span>
                    )}
                </div>

                {statementText && <div className={styles.prompt}>{statementText}</div>}
                <TaskItemExplanation data={item.data} />

                {(!isExtra || item.studentAnswer != null) && (
                    <div className={styles.answers}>
                        {/* У «лишнего» ввод ученика показывается нейтрально: это его реальный
                            ввод (например «6E» при опечатке), а не проверяемый ответ. */}
                        <div className={`${styles.answerRow} ${isExtra ? '' : item.correct ? styles.correctAnswer : styles.wrongAnswer}`}>
                            <span className={styles.answerLabel}>Ответ ученика:</span>
                            <span className={styles.answerValue}>{item.studentAnswer ?? '—'}</span>
                        </div>
                        {!isExtra && !item.correct && (
                            <div className={`${styles.answerRow} ${styles.correctAnswer}`}>
                                <span className={styles.answerLabel}>Правильный:</span>
                                <span className={styles.answerValue}>{item.correctAnswer}</span>
                            </div>
                        )}
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className={styles.positionItem}>
            <div className={styles.positionHeader}>
                <span className={styles.positionNum}>{`Пункт ${item.position + 1}`}</span>
                <span className={`${styles.status} ${item.correct ? styles.correct : styles.wrong}`}>
                    {item.correct ? <IconCheck /> : <IconCross />}
                </span>
            </div>

            {item.prompt && (
                <div className={styles.prompt}>{item.prompt}</div>
            )}
            <TaskItemExplanation data={item.data} />

            <div className={styles.answers}>
                <div className={`${styles.answerRow} ${item.correct ? styles.correctAnswer : styles.wrongAnswer}`}>
                    <span className={styles.answerLabel}>Ответ ученика:</span>
                    <span className={styles.answerValue}>{item.studentAnswer ?? '—'}</span>
                </div>
                {!item.correct && item.correctAnswer != null && (
                    <div className={`${styles.answerRow} ${styles.correctAnswer}`}>
                        <span className={styles.answerLabel}>Правильный:</span>
                        <span className={styles.answerValue}>{item.correctAnswer}</span>
                    </div>
                )}
            </div>
        </div>
    );
}
