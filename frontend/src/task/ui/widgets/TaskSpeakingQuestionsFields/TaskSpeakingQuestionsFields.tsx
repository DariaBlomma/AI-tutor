import { BaseInputTextarea } from '@/shared/ui-kit/BaseInputTextarea/BaseInputTextarea.tsx';
import type { TaskSpeakingQuestionsFieldsProps } from '@/task/types';
import styles from './TaskSpeakingQuestionsFields.module.scss';

// Блок вопросов устного «Диалог-расспроса» (speaking_questions): N текстовых вопросов без эталона.
// Ученик отвечает устно вне сайта — у пунктов нет полей ответа, только текст вопроса.
export function TaskSpeakingQuestionsFields({
    items,
    itemErrors,
    showErrors = false,
    disabled = false,
    onChange,
}: TaskSpeakingQuestionsFieldsProps) {
    return (
        <div className={styles.section}>
            <div className={styles.sectionTitle}>Вопросы для ученика</div>
            {items.map((item, index) => (
                <div
                    key={item.id}
                    className={`${styles.questionCard} ${disabled ? styles.locked : ''} ${
                        showErrors && itemErrors[item.id] ? styles.questionError : ''
                    }`}
                >
                    <div className={styles.questionHeader}>Вопрос {index + 1}</div>
                    <div className={styles.questionField}>
                        <BaseInputTextarea
                            label={`Текст вопроса ${index + 1}`}
                            isRequired
                            value={item.prompt}
                            placeholder="Например: Where is the museum located?"
                            onChange={(e) => onChange(item.id, { prompt: e.target.value })}
                            disabled={disabled}
                            readOnly={disabled}
                        />
                    </div>
                    {showErrors && itemErrors[item.id] && <div className={styles.itemError}>⚠ {itemErrors[item.id]}</div>}
                </div>
            ))}
        </div>
    );
}
