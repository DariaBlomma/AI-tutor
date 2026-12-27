import type { LessonSpeakingBlockProps } from '@/lesson/types';

import styles from './LessonSpeakingBlock.module.scss';

// Переиспользуемый блок «Вопросы для обсуждения» урока: необязательный заголовок,
// нумерованные вопросы (номер — белая цифра в фиолетовом круге) и блок Follow-up
// (жирная серая подпись). Текст вопросов — изящный serif (Lora). Оформлен в тонах
// сайта; без логики — данные пропсами.
export function LessonSpeakingBlock({ title, questions }: LessonSpeakingBlockProps) {
    return (
        <div className={styles.block}>
            {title && <h3 className={styles.title}>{title}</h3>}
            {questions.map((group, index) => (
                <div key={group.id} className={styles.item}>
                    <p className={styles.question}>
                        <span className={styles.number}>{index + 1}</span> {group.question}
                    </p>
                    {group.followUp && (
                        <p className={styles.followUp}>
                            <span className={styles.followUpLabel}>Follow-up:</span> {group.followUp}
                        </p>
                    )}
                </div>
            ))}
        </div>
    );
}
