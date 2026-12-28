import type { LessonConceptCheckProps } from '@/lesson/types';

import styles from './LessonConceptCheck.module.scss';

// Упражнение «Concept Check: Match the Situation» в оформлении Speaking-блока урока:
// фиолетовая карточка, обычный шрифт (без serif), вопрос к ситуации — серым без эмодзи.
// Ответы учителю рендерятся скрытым блоком (display: none) — в вёрстке есть, на экране не виден.
export function LessonConceptCheck({ title, instruction, situations, answers }: LessonConceptCheckProps) {
    return (
        <div className={styles.check}>
            {title && <h3 className={styles.title}>{title}</h3>}
            <p className={styles.text}>{instruction}</p>
            {situations.map((situation) => (
                <div key={situation.id} className={styles.item}>
                    <p className={styles.text}>
                        <span className={styles.label}>{situation.label}:</span> {situation.text}
                    </p>
                    <p className={styles.question}>{situation.question}</p>
                </div>
            ))}
            <div className={styles.answerKey}>
                <p className={styles.answerTitle}>Teacher’s Answer Key:</p>
                {answers.map((answer, index) => (
                    <p key={index} className={styles.answer}>
                        {index + 1}. {answer}
                    </p>
                ))}
            </div>
        </div>
    );
}
