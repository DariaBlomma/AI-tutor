import { BaseInputText } from '@/shared/ui-kit/BaseInputText/BaseInputText.tsx';
import { BaseSelectSingle } from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle.tsx';
import { LessonEditorAddButton } from '@/lesson/ui/base/LessonEditorAddButton/LessonEditorAddButton.tsx';
import { LessonEditorRow } from '@/lesson/ui/base/LessonEditorRow/LessonEditorRow.tsx';
import type { LessonTrueFalseSectionEditorProps } from '@/lesson/types';
import { TRUE_FALSE_ANSWER_OPTIONS } from '@/lesson/data';

import styles from './LessonTrueFalseSectionEditor.module.scss';

// Редактор True/False: утверждения списком, у каждого селект правильного ответа
// (форма-список без drag-and-drop; у ученика драг уже готов в LessonTrueFalseExercise).
export function LessonTrueFalseSectionEditor({ section, onChange }: LessonTrueFalseSectionEditorProps) {
    const updateStatement = (index: number, text: string) => {
        onChange({
            ...section,
            statements: section.statements.map((item, i) => (i === index ? { ...item, text } : item)),
        });
    };

    const updateAnswer = (statementId: string, isTrue: boolean) => {
        onChange({
            ...section,
            answers: { ...section.answers, [statementId]: { isTrue } },
        });
    };

    return (
        <div className={styles.list}>
            <BaseInputText
                label="Инструкция"
                isRequired
                value={section.instruction}
                onChange={(e) => onChange({ ...section, instruction: e.target.value })}
                placeholder="Drag the statements into the correct column."
            />
            {section.statements.map((statement, index) => (
                <LessonEditorRow
                    key={statement.id}
                    onRemove={() => {
                        const answers = { ...section.answers };
                        delete answers[statement.id];
                        onChange({
                            ...section,
                            statements: section.statements.filter((_, i) => i !== index),
                            answers,
                        });
                    }}
                >
                    <BaseInputText
                        label={`Утверждение ${index + 1}`}
                        isRequired
                        value={statement.text}
                        onChange={(e) => updateStatement(index, e.target.value)}
                        placeholder="People stay up late on New Year's Eve."
                    />
                    <BaseSelectSingle
                        label="Правильный ответ"
                        options={TRUE_FALSE_ANSWER_OPTIONS}
                        value={String(section.answers[statement.id]?.isTrue ?? true)}
                        onChange={(value) => updateAnswer(statement.id, value === 'true')}
                        isClearable={false}
                    />
                </LessonEditorRow>
            ))}
            <LessonEditorAddButton onClick={() => {
                const id = `s${section.statements.length + 1}`;
                onChange({
                    ...section,
                    statements: [...section.statements, { id, text: '' }],
                    answers: { ...section.answers, [id]: { isTrue: true } },
                });
            }}
            >
                + Добавить утверждение
            </LessonEditorAddButton>
        </div>
    );
}
