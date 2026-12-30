import { GapKind } from '@/grammar/types';
import { BaseInputText } from '@/shared/ui-kit/BaseInputText/BaseInputText.tsx';
import { BaseInputTextarea } from '@/shared/ui-kit/BaseInputTextarea/BaseInputTextarea.tsx';
import { BaseSelectSingle } from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle.tsx';
import { LessonEditorAddButton } from '@/lesson/ui/base/LessonEditorAddButton/LessonEditorAddButton.tsx';
import { LessonEditorRow } from '@/lesson/ui/base/LessonEditorRow/LessonEditorRow.tsx';
import type { LessonGapTextSectionEditorProps } from '@/lesson/types';
import { GAP_KIND_OPTIONS } from '@/lesson/data';

import styles from './LessonGapTextSectionEditor.module.scss';

// Редактор «Текст с пропусками»: абзацы textarea с маркерами {[id]} / {[id|подсказка]}
// + список пропусков (id, тип, допустимые ответы через запятую).
export function LessonGapTextSectionEditor({ section, onChange }: LessonGapTextSectionEditorProps) {
    const updateParagraphs = (text: string) => {
        onChange({ ...section, paragraphs: text.split('\n') });
    };

    const updateGap = (index: number, patch: Partial<{ id: string; kind: GapKind; answers: string[] }>) => {
        onChange({
            ...section,
            gaps: section.gaps.map((gap, i) => (i === index ? { ...gap, ...patch } : gap)),
        });
    };

    return (
        <div className={styles.list}>
            <BaseInputText
                label="Инструкция к тексту"
                isRequired
                value={section.textInstruction}
                onChange={(e) => onChange({ ...section, textInstruction: e.target.value })}
                placeholder="Fill the gaps with the correct form of the verb."
            />
            <BaseInputText
                label="Инструкция к банку (необязательно)"
                value={section.bankInstruction ?? ''}
                onChange={(e) => onChange({ ...section, bankInstruction: e.target.value })}
                placeholder="Use the words from the Word Bank."
            />
            <BaseInputTextarea
                label="Абзацы текста (каждая строка — абзац)"
                isRequired
                rows={6}
                value={section.paragraphs.join('\n')}
                onChange={(e) => updateParagraphs(e.target.value)}
                placeholder={'People {[g1]} gifts and {[g2|use the past form]} the house.'}
            />
            {section.gaps.map((gap, index) => (
                <LessonEditorRow
                    key={index}
                    onRemove={() => onChange({ ...section, gaps: section.gaps.filter((_, i) => i !== index) })}
                >
                    <BaseInputText
                        label={`id пропуска ${index + 1}`}
                        isRequired
                        value={gap.id}
                        onChange={(e) => updateGap(index, { id: e.target.value })}
                        placeholder="g1"
                    />
                    <BaseSelectSingle
                        label="Тип пропуска"
                        options={GAP_KIND_OPTIONS}
                        value={gap.kind}
                        onChange={(value) => updateGap(index, { kind: value })}
                        isClearable={false}
                    />
                    <BaseInputText
                        label="Ответы (через запятую)"
                        isRequired
                        value={gap.answers.join(', ')}
                        onChange={(e) => updateGap(index, {
                            answers: e.target.value.split(',').map((answer) => answer.trim()),
                        })}
                        placeholder="gave, exchanged"
                    />
                </LessonEditorRow>
            ))}
            <LessonEditorAddButton onClick={() => {
                const id = `g${section.gaps.length + 1}`;
                onChange({ ...section, gaps: [...section.gaps, { id, kind: GapKind.VERB, answers: [''] }] });
            }}
            >
                + Добавить пропуск
            </LessonEditorAddButton>
        </div>
    );
}
