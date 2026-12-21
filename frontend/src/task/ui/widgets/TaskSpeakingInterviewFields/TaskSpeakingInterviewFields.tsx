import { BaseAudioUpload } from '@/shared/ui-kit/BaseAudioUpload/BaseAudioUpload.tsx';
import { BaseInputText } from '@/shared/ui-kit/BaseInputText/BaseInputText.tsx';
import type { TaskSpeakingInterviewFieldsProps } from '@/task/types';
import { audioCheckHint } from '@/task/utils';
import styles from './TaskSpeakingInterviewFields.module.scss';

// Блок аудио устного «Интервью» (speaking_interview): внешняя ссылка или файл, загруженный
// на сервер (переключатель источника) — тот же формат аудио-материала, что и у аудирования.
// Расшифровки и пунктов у интервью нет: ученик записывает устные ответы вне сайта.
export function TaskSpeakingInterviewFields({
    audioUrl,
    audioSource,
    audioUploading,
    audioError,
    audioCheckStatus = 'idle',
    disabled = false,
    onAudioUrlChange,
    onAudioSourceChange,
    onAudioUploadingChange,
    onAudioRemove,
}: TaskSpeakingInterviewFieldsProps) {
    // Пока грузится новый файл, статус проверки относится к прежнему аудио — подсказку не показываем.
    const checkHint = audioUploading ? null : audioCheckHint(audioSource, audioCheckStatus);

    return (
        <div className={styles.section}>
            <div className={styles.sectionTitle}>Аудио интервью</div>

            <div className={styles.sourceSwitch}>
                <button
                    type="button"
                    className={`${styles.sourceOption} ${audioSource === 'link' ? styles.sourceOptionActive : ''}`}
                    aria-pressed={audioSource === 'link'}
                    disabled={disabled || audioUploading}
                    onClick={() => onAudioSourceChange('link')}
                >
                    Ссылка
                </button>
                <button
                    type="button"
                    className={`${styles.sourceOption} ${audioSource === 'file' ? styles.sourceOptionActive : ''}`}
                    aria-pressed={audioSource === 'file'}
                    disabled={disabled || audioUploading}
                    onClick={() => onAudioSourceChange('file')}
                >
                    Файл
                </button>
            </div>

            <div className={styles.field}>
                {audioSource === 'link' ? (
                    <BaseInputText
                        label="URL аудио"
                        isRequired
                        value={audioUrl}
                        error={audioError}
                        placeholder="https://example.com/interview.mp3"
                        disabled={disabled}
                        readOnly={disabled}
                        onChange={(e) => onAudioUrlChange(e.target.value)}
                    />
                ) : (
                    <BaseAudioUpload
                        label="Файл аудио"
                        isRequired
                        value={audioUrl}
                        error={audioError}
                        disabled={disabled}
                        onUploaded={onAudioUrlChange}
                        onRemoved={onAudioRemove}
                        onUploadingChange={onAudioUploadingChange}
                    />
                )}
                {checkHint && (
                    <div className={`${styles.fieldHint} ${audioCheckStatus === 'ok' ? styles.fieldHintOk : ''}`}>
                        {checkHint}
                    </div>
                )}
            </div>
        </div>
    );
}
