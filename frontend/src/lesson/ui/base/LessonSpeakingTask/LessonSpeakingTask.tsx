import type { LessonSpeakingTaskProps } from '@/lesson/types';

import styles from './LessonSpeakingTask.module.scss';

// Финальное Speaking-задание урока: инструкция и шаги разговора с названиями и
// словами-подсказками из банка (Hint words в скобках серым). Оформление как у
// Concept Check — фиолетовая карточка, обычный шрифт; без логики — данные пропсами.
export function LessonSpeakingTask({ instruction, steps }: LessonSpeakingTaskProps) {
    return (
        <div className={styles.task}>
            <p className={styles.text}>{instruction}</p>
            {steps.map((step) => (
                <div key={step.id} className={styles.item}>
                    <p className={styles.text}>
                        <span className={styles.label}>{step.label}:</span> {step.text}
                    </p>
                    {step.hintWords.length > 0 && (
                        <p className={styles.hint}>(Hint words: {step.hintWords.join(', ')})</p>
                    )}
                </div>
            ))}
        </div>
    );
}
