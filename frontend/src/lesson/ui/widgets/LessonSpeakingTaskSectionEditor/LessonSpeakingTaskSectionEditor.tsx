import { BaseInputText } from '@/shared/ui-kit/BaseInputText/BaseInputText.tsx';
import { LessonEditorAddButton } from '@/lesson/ui/base/LessonEditorAddButton/LessonEditorAddButton.tsx';
import { LessonEditorRow } from '@/lesson/ui/base/LessonEditorRow/LessonEditorRow.tsx';
import type { LessonSpeakingTaskSectionEditorProps } from '@/lesson/types';

import styles from './LessonSpeakingTaskSectionEditor.module.scss';

// Редактор финального Speaking Task: инструкция + шаги (название, задание,
// hint words через запятую — подсказки из банка слов).
export function LessonSpeakingTaskSectionEditor({ section, onChange }: LessonSpeakingTaskSectionEditorProps) {
    const updateStep = (index: number, patch: Partial<{ label: string; text: string; hintWords: string[] }>) => {
        onChange({
            ...section,
            steps: section.steps.map((step, i) => (i === index ? { ...step, ...patch } : step)),
        });
    };

    return (
        <div className={styles.list}>
            <BaseInputText
                label="Инструкция"
                isRequired
                value={section.instruction}
                onChange={(e) => onChange({ ...section, instruction: e.target.value })}
                placeholder="Speak about your favourite holiday. Follow the steps."
            />
            {section.steps.map((step, index) => (
                <LessonEditorRow
                    key={index}
                    onRemove={() => onChange({ ...section, steps: section.steps.filter((_, i) => i !== index) })}
                >
                    <BaseInputText
                        label={`Название шага ${index + 1}`}
                        isRequired
                        value={step.label}
                        onChange={(e) => updateStep(index, { label: e.target.value })}
                        placeholder="Step 1"
                    />
                    <BaseInputText
                        label="Задание шага"
                        isRequired
                        value={step.text}
                        onChange={(e) => updateStep(index, { text: e.target.value })}
                        placeholder="Describe how your family prepares for the holiday."
                    />
                    <BaseInputText
                        label="Hint words (через запятую)"
                        value={step.hintWords.join(', ')}
                        onChange={(e) => updateStep(index, {
                            hintWords: e.target.value.split(',').map((word) => word.trim()).filter(Boolean),
                        })}
                        placeholder="tradition, guests, decorate"
                    />
                </LessonEditorRow>
            ))}
            <LessonEditorAddButton onClick={() => {
                onChange({
                    ...section,
                    steps: [...section.steps, { label: `Step ${section.steps.length + 1}`, text: '', hintWords: [] }],
                });
            }}
            >
                + Добавить шаг
            </LessonEditorAddButton>
        </div>
    );
}
