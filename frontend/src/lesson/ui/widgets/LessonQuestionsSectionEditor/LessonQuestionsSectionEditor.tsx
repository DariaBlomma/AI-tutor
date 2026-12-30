import { BaseInputText } from '@/shared/ui-kit/BaseInputText/BaseInputText.tsx';
import { LessonEditorAddButton } from '@/lesson/ui/base/LessonEditorAddButton/LessonEditorAddButton.tsx';
import { LessonEditorRow } from '@/lesson/ui/base/LessonEditorRow/LessonEditorRow.tsx';
import type { LessonQuestionsSectionEditorProps } from '@/lesson/types';

import styles from './LessonQuestionsSectionEditor.module.scss';

// Редактор секции с вопросами (WARM_UP / OPEN_QUESTIONS): вопрос + опциональный follow-up.
export function LessonQuestionsSectionEditor({ section, onChange }: LessonQuestionsSectionEditorProps) {
    const updateQuestion = (index: number, question: string) => {
        onChange({
            ...section,
            questions: section.questions.map((item, i) => (i === index ? { ...item, question } : item)),
        });
    };

    const updateFollowUp = (index: number, followUp: string) => {
        onChange({
            ...section,
            questions: section.questions.map((item, i) => (
                i === index ? { ...item, followUp: followUp.trim() === '' ? undefined : followUp } : item
            )),
        });
    };

    return (
        <div className={styles.list}>
            {section.questions.map((item, index) => (
                <LessonEditorRow
                    key={index}
                    onRemove={() => onChange({ ...section, questions: section.questions.filter((_, i) => i !== index) })}
                >
                    <BaseInputText
                        label={`Вопрос ${index + 1}`}
                        isRequired
                        value={item.question}
                        onChange={(e) => updateQuestion(index, e.target.value)}
                        placeholder="Do you celebrate New Year?"
                    />
                    <BaseInputText
                        label="Follow-up (необязательно)"
                        value={item.followUp ?? ''}
                        onChange={(e) => updateFollowUp(index, e.target.value)}
                        placeholder="Why?"
                    />
                </LessonEditorRow>
            ))}
            <LessonEditorAddButton onClick={() => onChange({ ...section, questions: [...section.questions, { question: '' }] })}>
                + Добавить вопрос
            </LessonEditorAddButton>
        </div>
    );
}
