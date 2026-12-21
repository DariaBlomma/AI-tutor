import { BaseAudioUpload } from '@/shared/ui-kit/BaseAudioUpload/BaseAudioUpload.tsx';
import { BaseInputText } from '@/shared/ui-kit/BaseInputText/BaseInputText.tsx';
import { BaseInputTextarea } from '@/shared/ui-kit/BaseInputTextarea/BaseInputTextarea.tsx';
import { BaseRichTextEditor } from '@/shared/ui-kit/BaseRichTextEditor/BaseRichTextEditor.tsx';
import type { TaskExamFormatFieldsProps } from '@/task/types';
import { audioCheckHint } from '@/task/utils';
import styles from './TaskExamFormatFields.module.scss';

// Поля экзамен-формата matching (аудирование): аудио — внешняя ссылка или файл, загруженный
// на сервер (переключатель источника) + расшифровка записи (rich-text редактор: абзацы и выделения
// сохраняются как HTML), утверждения (по одному на строку — становятся пунктами data.text) и ответы
// одной строкой пар «цифра+буква» (1A 2B 3C).
// disabled блокирует аудио, утверждения и ответы; расшифровка записи редактируется всегда.
// per_item сюда не попадает — его пункты рендерятся карточками в TaskForm.
export function TaskExamFormatFields({
    audioUrl,
    audioSource,
    audioUploading,
    transcript,
    statementsText,
    answersText,
    onAudioUrlChange,
    onAudioSourceChange,
    onAudioUploadingChange,
    onAudioRemove,
    onTranscriptChange,
    onStatementsTextChange,
    onAnswersTextChange,
    audioError,
    audioCheckStatus = 'idle',
    transcriptError,
    statementsError,
    answersError,
    disabled = false,
}: TaskExamFormatFieldsProps) {
    // Пока грузится новый файл, статус проверки относится к прежнему аудио — подсказку не показываем.
    const checkHint = audioUploading ? null : audioCheckHint(audioSource, audioCheckStatus);

    return (
        <div className={styles.section}>
            <div className={styles.sectionTitle}>Аудио</div>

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
                        placeholder="https://example.com/audio.mp3"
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

            <div className={styles.field}>
                <BaseRichTextEditor
                    label="Расшифровка записи"
                    isRequired
                    value={transcript}
                    error={transcriptError}
                    placeholder="Текст записи целиком"
                    onChange={onTranscriptChange}
                />
            </div>

            <div className={styles.field}>
                <BaseInputTextarea
                    label="Утверждения (по одному на строку)"
                    isRequired
                    value={statementsText}
                    error={statementsError}
                    placeholder={'1. Первое утверждение\n2. Второе утверждение'}
                    disabled={disabled}
                    readOnly={disabled}
                    onChange={(e) => onStatementsTextChange(e.target.value)}
                />
            </div>

            <div className={styles.field}>
                <BaseInputText
                    label="Ответы (пары «номер + буква»)"
                    isRequired
                    value={answersText}
                    error={answersError}
                    placeholder="1A 2B 3C 4D 5E 6F"
                    disabled={disabled}
                    readOnly={disabled}
                    onChange={(e) => onAnswersTextChange(e.target.value)}
                />
            </div>
        </div>
    );
}
