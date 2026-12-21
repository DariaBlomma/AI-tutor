import { BaseInputTextarea } from '@/shared/ui-kit/BaseInputTextarea/BaseInputTextarea.tsx';
import type { TaskSpeakingQuestionsFieldsProps } from '@/task/types';
import styles from './TaskSpeakingQuestionsFields.module.scss';

// Блок пунктов устного «Диалог-расспроса» (speaking_questions): по одному пункту на строку —
// тот же формат ввода, что и утверждения аудирования. Это опоры, по которым ученик составит
// вопросы; на бэке они остаются пунктами с prompt (эталона нет), содержимое textarea
// никак не преобразуется, кроме отбрасывания нумерации.
export function TaskSpeakingQuestionsFields({ value, onChange, error, disabled = false }: TaskSpeakingQuestionsFieldsProps) {
    return (
        <div className={styles.section}>
            <div className={styles.sectionTitle}>Пункты</div>
            <div className={styles.field}>
                <BaseInputTextarea
                    label="Пункты (по одному на строку)"
                    isRequired
                    value={value}
                    error={error}
                    placeholder={'1. price\n2. location\n3. opening hours\n4. time of payment'}
                    disabled={disabled}
                    readOnly={disabled}
                    onChange={(e) => onChange(e.target.value)}
                />
            </div>
        </div>
    );
}
