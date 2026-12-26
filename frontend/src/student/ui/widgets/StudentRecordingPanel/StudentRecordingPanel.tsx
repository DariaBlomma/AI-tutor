import { useUnsavedChangesGuard } from '@/shared/hooks';
import { formatRecordingTime, isRecorderErrorStatus } from '@/shared/utils';
import { RecorderStatus } from '@/shared/types';
import { describeRecordingFlow } from '@/student/utils';
import { useWorkRecording } from '@/student/hooks';
import type { StudentRecordingPanelProps } from '@/student/types';
import { AudioPlayer } from '@/shared/ui-kit/AudioPlayer/AudioPlayer.tsx';
import { BaseConfirmModal } from '@/shared/ui-kit/BaseConfirmModal/BaseConfirmModal.tsx';
import styles from './StudentRecordingPanel.module.scss';

// Запись устного ответа учеником.
// Тренировка: «Начать запись» → «Остановить» → прослушивание → «Отправить на проверку».
// Контрольная: подготовка с отсчётом начинается сразу при открытии задания, отмена невозможна;
// запись начинается и останавливается сама и сразу уходит на проверку.
// Перезаписи нет. Если микрофон недоступен или запись сорвалась — сдача без записи. Уход со
// страницей с неотправленной записью требует подтверждения, закрытие вкладки — вопрос браузера.
export function StudentRecordingPanel(props: StudentRecordingPanelProps) {
    const { flow, isSubmitting, submitError } = props;
    const {
        state,
        hasUnsaved,
        recording,
        recordingUrl,
        timerLimitSeconds,
        start,
        stop,
        submitRecording,
        submitWithoutRecording,
    } = useWorkRecording(props);
    const blocker = useUnsavedChangesGuard(hasUnsaved);

    const isPreparing = state.status === RecorderStatus.PREPARING;
    // Отсчёт дошёл до нуля, а браузер ещё не выдал микрофон (открыт запрос разрешения).
    const isAwaitingMicrophone = isPreparing && state.prepareSecondsLeft === 0 && !state.microphoneReady;
    const isRecording = state.status === RecorderStatus.RECORDING;
    const isRecorded = state.status === RecorderStatus.RECORDED;
    const isFailed = isRecorderErrorStatus(state.status);
    // В тренировке запись начинает ученик: кнопка показана, пока записи нет.
    const isWaitingForStart = !flow.isExam && !isRecording && !isRecorded;
    // В контрольной готовая запись уходит сама: кнопка отправки остаётся только после сбоя отправки.
    const isManualSubmit = isRecorded && (!flow.isExam || submitError !== null);
    const isAutoSubmitting = isRecorded && flow.isExam && submitError === null;
    // Подсказка о ходе записи: в тренировке — пока записи нет, в контрольной — пока идёт подготовка.
    const showFlowHint = flow.isExam ? isPreparing : isWaitingForStart;

    return (
        <div className={styles.panel}>
            {showFlowHint && (
                <p className={styles.hint}>{describeRecordingFlow(flow)}</p>
            )}

            {flow.isExam && isPreparing && (
                <div className={styles.prepare}>
                    <span className={styles.prepareLabel}>Подготовка</span>
                    <span className={styles.prepareValue} role="timer" aria-label="Осталось подготовиться">
                        {formatRecordingTime(state.prepareSecondsLeft)}
                    </span>
                    <span className={styles.prepareNote}>
                        {isAwaitingMicrophone
                            ? 'ожидание доступа к микрофону — разрешите его в браузере, запись начнётся сразу'
                            : 'затем запись начнётся сама'}
                    </span>
                </div>
            )}

            {isRecording && (
                <>
                    <div className={styles.timer} role="timer" aria-label="Время записи">
                        <span className={styles.recordingDot} aria-hidden="true" />
                        <span className={styles.timerValue}>{formatRecordingTime(state.elapsedSeconds)}</span>
                        {timerLimitSeconds !== null && (
                            <span className={styles.timerLimit}>/ {formatRecordingTime(timerLimitSeconds)}</span>
                        )}
                    </div>
                    {flow.endsWithTaskAudio && (
                        <p className={styles.note}>Запись закончится вместе с аудио интервьюера.</p>
                    )}
                </>
            )}

            {isManualSubmit && recording && recordingUrl && (
                <div className={styles.preview}>
                    <div className={styles.previewHeader}>
                        <span className={styles.previewTitle}>Запись готова</span>
                        <span className={styles.duration}>{formatRecordingTime(recording.durationSeconds)}</span>
                    </div>
                    <AudioPlayer src={recordingUrl} />
                    <p className={styles.hint}>
                        {flow.isExam
                            ? 'Запись не ушла на проверку. Отправьте её кнопкой ниже.'
                            : 'Прослушайте запись: после отправки изменить её будет нельзя.'}
                    </p>
                </div>
            )}

            {isFailed && state.error && (
                <div className={styles.error} role="alert">
                    {state.error}
                </div>
            )}

            <div className={styles.actions}>
                {isRecording && flow.canFinishEarly && (
                    <button type="button" className={`${styles.button} ${styles.buttonStop}`} onClick={stop}>
                        {flow.isExam ? 'Завершить ответ' : 'Остановить'}
                    </button>
                )}

                {isAutoSubmitting && (
                    <div className={styles.status} role="status">
                        {isSubmitting ? 'Запись готова. Отправляем на проверку...' : 'Запись готова.'}
                    </div>
                )}

                {isManualSubmit && (
                    <button
                        type="button"
                        className={`${styles.button} ${styles.buttonPrimary}`}
                        onClick={submitRecording}
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? 'Отправляем...' : 'Отправить на проверку'}
                    </button>
                )}

                {isWaitingForStart && (
                    <button
                        type="button"
                        className={`${styles.button} ${styles.buttonPrimary}`}
                        onClick={() => void start()}
                        disabled={isAwaitingMicrophone || isSubmitting}
                    >
                        {isAwaitingMicrophone ? 'Запрос доступа к микрофону...' : 'Начать запись'}
                    </button>
                )}

                {isFailed && (
                    <>
                        {flow.isExam && (
                            <button
                                type="button"
                                className={`${styles.button} ${styles.buttonPrimary}`}
                                onClick={() => void start()}
                                disabled={isSubmitting}
                            >
                                Начать заново
                            </button>
                        )}
                        <button
                            type="button"
                            className={`${styles.button} ${styles.buttonSecondary}`}
                            onClick={submitWithoutRecording}
                            disabled={isSubmitting}
                        >
                            Сдать на проверку без записи
                        </button>
                    </>
                )}
            </div>

            {submitError && (
                <div className={styles.error} role="alert">
                    {submitError}
                </div>
            )}

            <BaseConfirmModal
                open={blocker.status === 'blocked'}
                title="Уход со страницы"
                text="Вы уверены, что хотите уйти? Есть несохранённые данные"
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
