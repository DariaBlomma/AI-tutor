import { Loader } from '@/shared/ui-kit/Loader/Loader.tsx';
import { AudioPlayer } from '@/shared/ui-kit/AudioPlayer/AudioPlayer.tsx';
import { PositionStrip } from '@/shared/widgets/PositionStrip/PositionStrip.tsx';
import { IconCheck, IconCross } from '@/shared/icons';
import { DictionaryTrainingProgress } from '@/dictionary/ui/base/DictionaryTrainingProgress/DictionaryTrainingProgress.tsx';
import { useDictionaryReview } from '@/dictionary/hooks';
import type { DictionaryReviewSessionProps } from '@/dictionary/types';
import { getDictionaryReviewStripState } from '@/dictionary/utils';

import styles from './DictionaryReviewSession.module.scss';

// Проверка «Произношения» (учитель): сам загружает старейшую попытку ученика на проверке и
// показывает по одному слову — английское слово с транскрипцией, запись ученика и две кнопки-
// иконки «Верно» (✓) / «Неверно» (✗) — как вердикты в отчёте по заданию (нажатая подсвечивается,
// отметка сохранена; правок нет). Через секунду с небольшим открывается следующее слово, после
// последнего — следующая попытка этого ученика, а когда проверять нечего — «Всё проверено».
export function DictionaryReviewSession({ dictionaryId, studentId }: DictionaryReviewSessionProps) {
    const review = useDictionaryReview(dictionaryId, studentId);
    const { attempt, currentWord, verdict, isDone, isLoading, startError, markError } = review;

    if (isLoading) {
        return <Loader />;
    }

    if (startError) {
        return (
            <div className={styles.error}>
                <p>Не удалось открыть проверку</p>
                {startError && <p className={styles.errorDetail}>{startError}</p>}
            </div>
        );
    }

    if (isDone || !attempt || !currentWord) {
        return <p className={styles.notice}>Все попытки уже проверены</p>;
    }

    return (
        <>
            <header className={styles.header}>
                <h1>{attempt.vocabularyTitle}</h1>
                {attempt.studentName && <p className={styles.student}>Ученик: {attempt.studentName}</p>}
            </header>
            <DictionaryTrainingProgress position={review.position} total={review.totalWords} />
            <PositionStrip
                cells={attempt.words.map((word) => ({
                    key: word.id,
                    label: String(word.sortOrder),
                    state: getDictionaryReviewStripState(word, currentWord.id),
                }))}
            />
            <div className={styles.card}>
                <p className={styles.word}>{currentWord.word}</p>
                {currentWord.transcription && (
                    <p className={styles.transcription}>{currentWord.transcription}</p>
                )}
                <div className={styles.audio}>
                    {currentWord.audioUrl
                        ? <AudioPlayer src={currentWord.audioUrl} />
                        : <span className={styles.noAudio}>Нет записи</span>}
                </div>
                <div className={styles.actions}>
                    <button
                        type="button"
                        aria-label="Верно"
                        title="Верно"
                        disabled={review.isSaving}
                        className={[
                            styles.mark,
                            verdict?.wordId === currentWord.id && verdict.isCorrect ? styles.picked : '',
                        ].join(' ')}
                        onClick={() => review.mark(true)}
                    >
                        <IconCheck width={16} height={16} />
                    </button>
                    <button
                        type="button"
                        aria-label="Неверно"
                        title="Неверно"
                        disabled={review.isSaving}
                        className={[
                            styles.mark,
                            styles.incorrect,
                            verdict?.wordId === currentWord.id && !verdict.isCorrect ? styles.picked : '',
                        ].join(' ')}
                        onClick={() => review.mark(false)}
                    >
                        <IconCross width={16} height={16} />
                    </button>
                </div>
                {markError && (
                    <p className={styles.markError} role="alert">
                        {markError}
                    </p>
                )}
            </div>
        </>
    );
}
