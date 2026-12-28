import type { LessonVocabBankProps } from '@/lesson/types';

import styles from './LessonVocabBank.module.scss';

// Банк слов урока: чипы «слово /транскрипция/ – перевод» в фиолетовом контейнере —
// оформление как у банка грамматики (GrammarWordBank); без логики — данные пропсами.
// Рендерится фрагментом: заголовок и инструкция прокручиваются, а закрепляется (isPinned)
// сам div с чипами — sticky-элемент обязан быть прямым ребёнком обёртки закрепления,
// иначе он ограничен блоком банка и не дотянется до следующих секций.
export function LessonVocabBank({ title, instruction, entries, isPinned }: LessonVocabBankProps) {
    return (
        <>
            {title && <h3 className={styles.title}>{title}</h3>}
            {instruction && <p className={styles.instruction}>{instruction}</p>}
            <div className={isPinned ? `${styles.grid} ${styles.pinned}` : styles.grid}>
                {entries.map((entry) => (
                    <div key={entry.id} className={styles.entry}>
                        <span className={styles.word}>{entry.word}</span>
                        <span className={styles.transcription}>{entry.transcription}</span>
                        <span className={styles.translation}>{entry.translation}</span>
                    </div>
                ))}
            </div>
        </>
    );
}
