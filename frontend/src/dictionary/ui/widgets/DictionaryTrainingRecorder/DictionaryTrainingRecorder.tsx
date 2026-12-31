import { useEffect, useRef } from 'react';

import { BaseConfirmModal } from '@/shared/ui-kit/BaseConfirmModal/BaseConfirmModal.tsx';
import { useAudioRecorder, useUnsavedChangesGuard } from '@/shared/hooks';
import { formatRecordingTime, isRecorderErrorStatus } from '@/shared/utils';
import { RecorderStatus } from '@/shared/types';
import type { DictionaryTrainingRecorderProps } from '@/dictionary/types';
import { DICTIONARY_RECORDING_MAX_SECONDS } from '@/dictionary/utils';

import styles from './DictionaryTrainingRecorder.module.scss';

// Запись слова («Произношение»): «Начать запись» → «Остановить» → запись сразу уходит на сервер,
// и открывается следующее слово. Перезаписи нет. Если микрофон недоступен или запись сорвалась —
// можно начать снова; если запись не отправилась — кнопка «Отправить ещё раз». Уход со страницы
// с идущей записью требует подтверждения, закрытие вкладки — вопрос браузера.
export function DictionaryTrainingRecorder({ isUploading, isUploadFailed, onRecorded }: DictionaryTrainingRecorderProps) {
    const { state, hasUnsaved, recording, start, stop } = useAudioRecorder({
        maxSeconds: DICTIONARY_RECORDING_MAX_SECONDS,
    });
    const blocker = useUnsavedChangesGuard(hasUnsaved);
    // Запись уходит на сервер один раз — сразу после остановки; повторно только кнопкой при сбое.
    const sentRef = useRef(false);
    const isRecorded = state.status === RecorderStatus.RECORDED;

    useEffect(() => {
        if (isRecorded && recording && !sentRef.current) {
            sentRef.current = true;
            onRecorded(recording);
        }
    }, [isRecorded, recording, onRecorded]);

    const isPreparing = state.status === RecorderStatus.PREPARING;
    const isAwaitingMicrophone = isPreparing && state.prepareSecondsLeft === 0 && !state.microphoneReady;
    const isRecording = state.status === RecorderStatus.RECORDING;
    const isIdle = state.status === RecorderStatus.IDLE;
    const isFailed = isRecorderErrorStatus(state.status);

    return (
        <div className={styles.recorder}>
            {isRecording && (
                <div className={styles.timer} role="timer" aria-label="Время записи">
                    <span className={styles.recordingDot} aria-hidden="true" />
                    <span className={styles.timerValue}>{formatRecordingTime(state.elapsedSeconds)}</span>
                    <span className={styles.timerLimit}>/ {formatRecordingTime(DICTIONARY_RECORDING_MAX_SECONDS)}</span>
                </div>
            )}

            {isPreparing && (
                <p className={styles.status} role="status">
                    {isAwaitingMicrophone
                        ? 'Запрос доступа к микрофону — разрешите его в браузере, запись начнётся сразу'
                        : 'Подготовка записи…'}
                </p>
            )}

            {isUploading && (
                <p className={styles.status} role="status">
                    Сохраняем запись…
                </p>
            )}

            {isFailed && state.error && (
                <p className={styles.error} role="alert">
                    {state.error}
                </p>
            )}

            <div className={styles.actions}>
                {isRecording && (
                    <button type="button" className={`${styles.button} ${styles.buttonStop}`} onClick={stop}>
                        Остановить
                    </button>
                )}

                {isIdle && (
                    <button type="button" className={`${styles.button} ${styles.buttonPrimary}`} onClick={() => void start()}>
                        Начать запись
                    </button>
                )}

                {isFailed && (
                    <button type="button" className={`${styles.button} ${styles.buttonSecondary}`} onClick={() => void start()}>
                        Попробовать снова
                    </button>
                )}

                {isRecorded && isUploadFailed && recording && (
                    <button
                        type="button"
                        className={`${styles.button} ${styles.buttonPrimary}`}
                        onClick={() => onRecorded(recording)}
                    >
                        Отправить ещё раз
                    </button>
                )}
            </div>

            <BaseConfirmModal
                open={blocker.status === 'blocked'}
                title="Уход со страницы"
                text="Вы уверены, что хотите уйти? Запись слова не сохранена."
                confirmLabel="Уйти"
                cancelLabel="Остаться"
                onConfirm={() => {
                    if (blocker.status === 'blocked') blocker.proceed();
                }}
                onCancel={() => {
                    if (blocker.status === 'blocked') blocker.reset();
                }}
            />
        </div>
    );
}
