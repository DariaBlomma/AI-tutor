import { BaseInputText } from '@/shared/ui-kit/BaseInputText/BaseInputText';
import { BaseInputTextarea } from '@/shared/ui-kit/BaseInputTextarea/BaseInputTextarea';
import { BaseRichTextEditor } from '@/shared/ui-kit/BaseRichTextEditor/BaseRichTextEditor.tsx';
import type { TaskExamFormatFieldsProps } from '@/task/types';
import styles from './TaskExamFormatFields.module.scss';

// Поля экзамен-формата matching (аудирование): URL аудио + расшифровка записи
// (rich-text редактор: абзацы и выделения сохраняются как HTML),
// утверждения (по одному на строку — становятся пунктами data.text) и ответы
// одной строкой пар «цифра+буква» (1A 2B 3C).
// disabled блокирует URL аудио, утверждения и ответы; расшифровка записи редактируется всегда.
// per_item сюда не попадает — его пункты рендерятся карточками в TaskForm.
export function TaskExamFormatFields({
    audioUrl,
    transcript,
    statementsText,
    answersText,
    onAudioUrlChange,
    onTranscriptChange,
    onStatementsTextChange,
    onAnswersTextChange,
    audioError,
    audioCheckStatus,
    transcriptError,
    statementsError,
    answersError,
    disabled = false,
}: TaskExamFormatFieldsProps) {
    return (
        <div className={styles.section}>
            <div className={styles.sectionTitle}>Аудио</div>
            <div className={styles.field}>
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
                {audioUrl.trim() && audioCheckStatus === 'checking' && <div className={styles.fieldHint}>Проверяем ссылку…</div>}
                {audioUrl.trim() && audioCheckStatus === 'ok' && <div className={`${styles.fieldHint} ${styles.fieldHintOk}`}>✓ Ссылка работает</div>}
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
