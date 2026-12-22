import { BaseInputTextarea } from '@/shared/ui-kit/BaseInputTextarea/BaseInputTextarea.tsx';
import type { GapFillHintsMode, TaskGapFillFieldsProps } from '@/task/types';
import styles from './TaskGapFillFields.module.scss';

const MODE_OPTIONS: ReadonlyArray<{ value: GapFillHintsMode; label: string }> = [
    { value: 'word_bank', label: 'Банк слов' },
    { value: 'hints_in_text', label: 'Слово в скобках' },
];

// Блок пунктов gap fill (обычное задание): предложения с пропуском «___», ответы и пояснения —
// нумерованными списками textarea (по одному на строку, тот же формат, что у утверждений
// matching). Режим подсказок: «банк слов» — отдельный список слов (tasks.context.wordBank),
// «слово в скобках» — подсказка в тексте предложения «I ___ to school (go)».
export function TaskGapFillFields({
    mode,
    sentences,
    answers,
    wordBank,
    explanations,
    sentencesError,
    answersError,
    wordBankError,
    explanationsError,
    disabled = false,
    onModeChange,
    onSentencesChange,
    onAnswersChange,
    onWordBankChange,
    onExplanationsChange,
}: TaskGapFillFieldsProps) {
    return (
        <div className={styles.section}>
            <div className={styles.sectionTitle}>Пункты</div>

            <div className={styles.modeRow}>
                {MODE_OPTIONS.map((option) => (
                    <button
                        key={option.value}
                        type="button"
                        className={`${styles.modeOption} ${mode === option.value ? styles.modeOptionActive : ''}`}
                        aria-pressed={mode === option.value}
                        disabled={disabled}
                        onClick={() => onModeChange(option.value)}
                    >
                        {option.label}
                    </button>
                ))}
            </div>

            <div className={styles.field}>
                <BaseInputTextarea
                    label="Предложения (по одному на строку, пропуск — ___)"
                    isRequired
                    value={sentences}
                    error={sentencesError}
                    placeholder={
                        mode === 'hints_in_text'
                            ? '1. I ___ to school (go)\n2. He ___ a dinner (have)'
                            : '1. I ___ to school\n2. He ___ a dinner'
                    }
                    disabled={disabled}
                    readOnly={disabled}
                    onChange={(e) => onSentencesChange(e.target.value)}
                />
            </div>

            <div className={styles.field}>
                <BaseInputTextarea
                    label="Ответы (по одному на строку — как в предложениях)"
                    isRequired
                    value={answers}
                    error={answersError}
                    placeholder={'1. went\n2. had'}
                    disabled={disabled}
                    readOnly={disabled}
                    onChange={(e) => onAnswersChange(e.target.value)}
                />
            </div>

            {mode === 'word_bank' && (
                <div className={styles.field}>
                    <BaseInputTextarea
                        label="Банк слов (через запятую)"
                        isRequired
                        value={wordBank}
                        error={wordBankError}
                        placeholder="go, went, gone, have, had"
                        disabled={disabled}
                        readOnly={disabled}
                        onChange={(e) => onWordBankChange(e.target.value)}
                    />
                </div>
            )}

            <div className={styles.field}>
                <BaseInputTextarea
                    label="Пояснения (необязательно, по одному на строку)"
                    value={explanations}
                    error={explanationsError}
                    placeholder={'1. Past Simple\n2. Past Simple'}
                    disabled={disabled}
                    readOnly={disabled}
                    onChange={(e) => onExplanationsChange(e.target.value)}
                />
            </div>
        </div>
    );
}
