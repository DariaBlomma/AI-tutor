import { Loader } from '@/shared/ui-kit/Loader/Loader.tsx';
import { PositionStrip } from '@/shared/widgets/PositionStrip/PositionStrip.tsx';
import { VocabularyMode } from '@/dictionary/types';
import { useVocabularyTraining } from '@/dictionary/hooks';
import { DictionaryTrainingAnswer } from '@/dictionary/ui/base/DictionaryTrainingAnswer/DictionaryTrainingAnswer.tsx';
import { DictionaryTrainingProgress } from '@/dictionary/ui/base/DictionaryTrainingProgress/DictionaryTrainingProgress.tsx';
import { DictionaryTrainingRecorder } from '@/dictionary/ui/widgets/DictionaryTrainingRecorder/DictionaryTrainingRecorder.tsx';
import type { DictionaryTrainingSessionProps } from '@/dictionary/types';
import { getDictionaryWordStripState } from '@/dictionary/utils';

import styles from './DictionaryTrainingSession.module.scss';

// Прохождение словаря: сам начинает или продолжает попытку и показывает по одному слову — «Новые
// слова»: перевод, поле ввода и кнопка «Проверить» (верность сразу — зелёный/красный номер на
// полосе, при ошибке — правильное слово), затем «Далее» открывает следующее слово; «Произношение»:
// слово с транскрипцией и запись, после отправки — следующее слово само. После последнего слова —
// детальный отчёт.
export function DictionaryTrainingSession({ dictionaryId }: DictionaryTrainingSessionProps) {
    const training = useVocabularyTraining(dictionaryId);
    const { session, currentWord, checkedWord, checkedResult, isLoading, startError, saveError } = training;

    if (isLoading) {
        return <Loader />;
    }

    if (startError || !session) {
        return (
            <div className={styles.error}>
                <p>Не удалось начать проход</p>
                {startError && <p className={styles.errorDetail}>{startError}</p>}
            </div>
        );
    }

    // Результат проверки держим на экране до «Далее»: показываем проверенное слово, а не следующее.
    const displayedWord = checkedWord ?? currentWord;

    if (!displayedWord) {
        // Все слова отвечены — сервер уже завершил попытку, отчёт открывается сам.
        return <p className={styles.notice}>Все слова отвечены. Открываем отчёт…</p>;
    }

    const isPronunciation = session.mode === VocabularyMode.PRONUNCIATION;

    return (
        <>
            <header className={styles.header}>
                <h1>{session.title}</h1>
            </header>
            <DictionaryTrainingProgress position={displayedWord.sortOrder} total={training.totalWords} />
            <PositionStrip
                cells={session.words.map((word) => ({
                    key: word.id,
                    label: String(word.sortOrder),
                    state: getDictionaryWordStripState(word, displayedWord.id, training.checkResults),
                }))}
            />
            <div className={styles.card}>
                <p className={styles.prompt}>{displayedWord.prompt}</p>
                {displayedWord.transcription && (
                    <p className={styles.transcription}>{displayedWord.transcription}</p>
                )}
                {isPronunciation ? (
                    <DictionaryTrainingRecorder
                        key={displayedWord.id}
                        isUploading={training.isSaving}
                        isUploadFailed={saveError !== null}
                        onRecorded={training.uploadRecording}
                    />
                ) : (
                    <DictionaryTrainingAnswer
                        key={displayedWord.id}
                        isDisabled={training.isSaving}
                        result={checkedResult}
                        onCheck={training.submitAnswer}
                        onNext={training.nextWord}
                    />
                )}
            </div>
            {saveError && (
                <p className={styles.saveError} role="alert">
                    {saveError}
                </p>
            )}
        </>
    );
}
