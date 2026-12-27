import type { GrammarWordBankProps, WordBankEntry } from '@/grammar/types';
import { normalizeGapAnswer } from '@/grammar/utils';

import styles from './GrammarWordBank.module.scss';

// Банк слов упражнения с переводом. Переиспользуемый: без логики — использованность
// слова (правильно вставлено хотя бы в один пропуск) приходит пропсом, и слово
// зачёркивается автоматически.
export function GrammarWordBank({ entries, usedWords }: GrammarWordBankProps) {
    const isWordUsed = (entry: WordBankEntry) => usedWords.includes(normalizeGapAnswer(entry.word));

    return (
        <div className={styles.grid}>
            {entries.map((entry) => (
                <div key={entry.id} className={isWordUsed(entry) ? styles.entryUsed : styles.entry}>
                    <span className={styles.word}>{entry.word}</span>
                    <span className={styles.translation}>{entry.translation}</span>
                </div>
            ))}
        </div>
    );
}
