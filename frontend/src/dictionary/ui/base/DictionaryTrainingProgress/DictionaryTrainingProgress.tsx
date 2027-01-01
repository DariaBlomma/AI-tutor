import type { DictionaryTrainingProgressProps } from '@/dictionary/types';

import styles from './DictionaryTrainingProgress.module.scss';

// Прогресс прохождения: «3 из 10» и полоса — как у прохождения задания.
export function DictionaryTrainingProgress({ position, total }: DictionaryTrainingProgressProps) {
    const percent = total === 0 ? 0 : Math.round(((position - 1) / total) * 100);

    return (
        <div className={styles.progress}>
            <div className={styles.progressTop}>
                <span className={styles.progressLabel}>
                    {position} из {total}
                </span>
            </div>
            <div className={styles.progressBar}>
                <div className={styles.progressFill} style={{ width: `${percent}%` }} />
            </div>
        </div>
    );
}
