import { BaseInputText } from '@/shared/ui-kit/BaseInputText/BaseInputText';
import { pairsAnswerExample, sequenceAnswerExample } from '@/task/utils/examFormat';
import type { TaskExamFormatFieldsProps } from '@/task/types';
import styles from './TaskExamFormatFields.module.scss';

// Поля экзамен-формата для аудирования (pairs_input / sequence_input): URL аудио,
// список утверждений (для pairs) и ответ-последовательность.
// per_item сюда не попадает — его пункты рендерятся карточками в TaskForm.
export function TaskExamFormatFields({
    rules,
    audioUrl,
    statements,
    pairsAnswer,
    sequenceAnswer,
    onAudioUrlChange,
    onStatementChange,
    onPairsAnswerChange,
    onSequenceAnswerChange,
    audioError,
    audioCheckStatus,
    statementsError,
    answerError,
    disabled = false,
}: TaskExamFormatFieldsProps) {
    const isPairs = rules.layout === 'pairs_input';
    const example = isPairs ? pairsAnswerExample(rules) : sequenceAnswerExample(rules);
    const pairsCount = rules.answer?.pairs ?? 6;
    const length = rules.answer?.length ?? 4;
    const statementsCount = typeof rules.statements === 'number' ? rules.statements : 7;

    const answerValue = isPairs ? pairsAnswer : sequenceAnswer;
    const onAnswerChange = isPairs ? onPairsAnswerChange : onSequenceAnswerChange;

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

            {/* Утверждения 1–N (только pairs_input): варианты, с которыми сопоставляют говорящих A–F. */}
            {isPairs && statementsCount > 0 && (
                <>
                    <div className={styles.sectionTitle}>Утверждения (1–{statementsCount})</div>
                    {Array.from({ length: statementsCount }, (_, index) => (
                        <div className={styles.field} key={index}>
                            <BaseInputText
                                label={`Утверждение ${index + 1}`}
                                isRequired
                                value={statements[index] ?? ''}
                                disabled={disabled}
                                readOnly={disabled}
                                onChange={(e) => onStatementChange(index, e.target.value)}
                            />
                        </div>
                    ))}
                    {statementsError && <div className={styles.fieldError}>{statementsError}</div>}
                </>
            )}

            <div className={styles.sectionTitle}>Ответ</div>
            <div className={styles.field}>
                <BaseInputText
                    label={isPairs ? `Ответ (${pairsCount} пар)` : `Ответ (${length} цифры)`}
                    isRequired
                    value={answerValue}
                    error={answerError}
                    placeholder={example}
                    disabled={disabled}
                    readOnly={disabled}
                    onChange={(e) => onAnswerChange(e.target.value)}
                />
            </div>
        </div>
    );
}
