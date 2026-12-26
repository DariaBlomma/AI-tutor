import { AudioPlayer } from '@/shared/ui-kit/AudioPlayer/AudioPlayer.tsx';
import { formatRecordingTime } from '@/shared/utils';
import { isRecordedAnswerMechanic } from '@/task/utils';
import { RECORDING_MISSING_LABELS, TRANSCRIPTION_STATUS_LABELS } from '@/speaking/utils';
import { TranscriptionStatus } from '@/speaking/types';
import type { SpeakingAnswerBlockProps } from '@/speaking/types';
import styles from './SpeakingAnswerBlock.module.scss';

// «Ответ ученика»: запись устного ответа и статус её автоматической расшифровки. Единый блок для
// формы проверки и отчётов учителя и ученика. Для механик без записи (письмо, эссе) не показывается.
export function SpeakingAnswerBlock({
    className,
    mechanic,
    recording,
    recordingPurged,
    transcription,
    onRetryTranscription,
    isRetryingTranscription = false,
    retryTranscriptionError = null,
}: SpeakingAnswerBlockProps) {
    if (!isRecordedAnswerMechanic(mechanic)) return null;

    const isFailed = transcription?.status === TranscriptionStatus.FAILED;

    return (
        <section className={className}>
            <h2 className={styles.title}>Ответ ученика</h2>

            {recording ? (
                <>
                    <AudioPlayer src={recording.audioUrl} />
                    {recording.durationSeconds != null && (
                        <div className={styles.meta}>
                            Длительность: {formatRecordingTime(recording.durationSeconds)}
                        </div>
                    )}
                </>
            ) : (
                <div className={styles.missing}>
                    {recordingPurged ? RECORDING_MISSING_LABELS.purged : RECORDING_MISSING_LABELS.offSite}
                </div>
            )}

            {transcription && (
                <div className={styles.transcription}>
                    <span className={`${styles.transcriptionStatus} ${isFailed ? styles.transcriptionStatusFailed : ''}`}>
                        {TRANSCRIPTION_STATUS_LABELS[transcription.status]}
                    </span>
                    {isFailed && transcription.errorMessage && (
                        <span className={styles.transcriptionError}>{transcription.errorMessage}</span>
                    )}
                    {isFailed && onRetryTranscription && (
                        <button
                            type="button"
                            className={styles.retryBtn}
                            onClick={onRetryTranscription}
                            disabled={isRetryingTranscription}
                        >
                            {isRetryingTranscription ? 'Повторяем...' : 'Повторить'}
                        </button>
                    )}
                </div>
            )}

            {retryTranscriptionError && (
                <div className={styles.transcriptionError} role="alert">
                    {retryTranscriptionError}
                </div>
            )}
        </section>
    );
}
