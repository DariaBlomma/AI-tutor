import { BaseInputText } from '@/shared/ui-kit/BaseInputText/BaseInputText.tsx';
import { LessonEditorAddButton } from '@/lesson/ui/base/LessonEditorAddButton/LessonEditorAddButton.tsx';
import { LessonEditorRow } from '@/lesson/ui/base/LessonEditorRow/LessonEditorRow.tsx';
import type { LessonVocabMatchingSectionEditorProps } from '@/lesson/types';

import styles from './LessonVocabMatchingSectionEditor.module.scss';

// Редактор «Concept Check: Match the Situation»: инструкция + ситуации (label/text/question)
// + ключ ответов для учителя (answers — скрытый блок в UI урока).
export function LessonVocabMatchingSectionEditor({ section, onChange }: LessonVocabMatchingSectionEditorProps) {
    const updateSituation = (index: number, patch: Partial<{ label: string; text: string; question: string }>) => {
        onChange({
            ...section,
            situations: section.situations.map((item, i) => (i === index ? { ...item, ...patch } : item)),
        });
    };

    const updateAnswer = (index: number, answer: string) => {
        onChange({
            ...section,
            answers: section.answers.map((item, i) => (i === index ? answer : item)),
        });
    };

    return (
        <div className={styles.list}>
            <BaseInputText
                label="Инструкция"
                isRequired
                value={section.instruction}
                onChange={(e) => onChange({ ...section, instruction: e.target.value })}
                placeholder="Match the situation with the word from the bank."
            />
            {section.situations.map((situation, index) => (
                <LessonEditorRow
                    key={index}
                    onRemove={() => onChange({
                        ...section,
                        situations: section.situations.filter((_, i) => i !== index),
                        answers: section.answers.filter((_, i) => i !== index),
                    })}
                >
                    <BaseInputText
                        label={`Метка ${index + 1}`}
                        isRequired
                        value={situation.label}
                        onChange={(e) => updateSituation(index, { label: e.target.value })}
                        placeholder="Situation 1"
                    />
                    <BaseInputText
                        label="Текст ситуации"
                        isRequired
                        value={situation.text}
                        onChange={(e) => updateSituation(index, { text: e.target.value })}
                        placeholder="People visit friends and give presents."
                    />
                    <BaseInputText
                        label="Вопрос"
                        isRequired
                        value={situation.question}
                        onChange={(e) => updateSituation(index, { question: e.target.value })}
                        placeholder="Which word describes it?"
                    />
                    <BaseInputText
                        label="Ответ (ключ для учителя)"
                        isRequired
                        value={section.answers[index] ?? ''}
                        onChange={(e) => updateAnswer(index, e.target.value)}
                        placeholder="celebrate"
                    />
                </LessonEditorRow>
            ))}
            <LessonEditorAddButton onClick={() => {
                onChange({
                    ...section,
                    situations: [...section.situations, { label: `Situation ${section.situations.length + 1}`, text: '', question: '' }],
                    answers: [...section.answers, ''],
                });
            }}
            >
                + Добавить ситуацию
            </LessonEditorAddButton>
        </div>
    );
}
