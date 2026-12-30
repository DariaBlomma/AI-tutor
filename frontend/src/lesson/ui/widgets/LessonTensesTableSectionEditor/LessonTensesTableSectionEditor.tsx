import { TENSE_ASPECTS, TENSE_AXIS_LABELS, TENSE_ASPECT_LABELS, TENSE_AXES } from '@/grammar/data';
import { findTenseCell } from '@/grammar/utils';
import type { TenseAspect, TenseAxis } from '@/grammar/types';
import { BaseInputText } from '@/shared/ui-kit/BaseInputText/BaseInputText.tsx';
import { BaseSelectSingle } from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle.tsx';
import { LessonEditorAddButton } from '@/lesson/ui/base/LessonEditorAddButton/LessonEditorAddButton.tsx';
import { LessonEditorRow } from '@/lesson/ui/base/LessonEditorRow/LessonEditorRow.tsx';
import type { LessonTensesTableSectionEditorProps } from '@/lesson/types';

import styles from './LessonTensesTableSectionEditor.module.scss';

const cellKey = (axis: TenseAxis, aspect: TenseAspect): string => `${axis}/${aspect}`;

// Редактор «Таблица времён»: сетка фиксирована (заголовки и цвета — пресет грамматики).
// Учитель отмечает флагами, какие ячейки принимают ответы (drop-таргеты) и какие подсвечены,
// вводит предложения и назначает каждому правильную ячейку селектом.
export function LessonTensesTableSectionEditor({ section, onChange }: LessonTensesTableSectionEditorProps) {
    const updateCellFlag = (axis: TenseAxis, aspect: TenseAspect, patch: { droppable?: boolean; highlighted?: boolean }) => {
        onChange({
            ...section,
            cells: section.cells.map((cell) => (
                cell.axis === axis && cell.aspect === aspect ? { ...cell, ...patch } : cell
            )),
        });
    };

    const updateSentence = (index: number, patch: Partial<{ text: string; emphasis?: string }>) => {
        onChange({
            ...section,
            sentences: section.sentences.map((sentence, i) => (i === index ? { ...sentence, ...patch } : sentence)),
        });
    };

    const droppableCells = section.cells.filter((cell) => cell.droppable);
    const cellOptions = droppableCells.map((cell) => ({
        value: cellKey(cell.axis, cell.aspect),
        label: findTenseCell(cell.axis, cell.aspect)?.title ?? cellKey(cell.axis, cell.aspect),
    }));

    return (
        <div className={styles.list}>
            <BaseInputText
                label="Инструкция (необязательно)"
                value={section.instruction ?? ''}
                onChange={(e) => onChange({ ...section, instruction: e.target.value })}
                placeholder="Drag the sentences into the correct tense."
            />
            <div className={styles.gridWrap}>
                <table className={styles.grid}>
                    <thead>
                        <tr>
                            <th className={styles.corner} />
                            {TENSE_AXES.map((axis) => (
                                <th key={axis} className={styles.headCell}>{TENSE_AXIS_LABELS[axis]}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {TENSE_ASPECTS.map((aspect: TenseAspect) => (
                            <tr key={aspect}>
                                <th className={styles.headCell}>{TENSE_ASPECT_LABELS[aspect]}</th>
                                {TENSE_AXES.map((axis: TenseAxis) => {
                                    const cell = section.cells.find((item) => item.axis === axis && item.aspect === aspect);
                                    return (
                                        <td key={axis} className={styles.cell}>
                                            <label className={styles.flag}>
                                                <input
                                                    type="checkbox"
                                                    checked={cell?.droppable ?? false}
                                                    onChange={(e) => updateCellFlag(axis, aspect, { droppable: e.target.checked })}
                                                />
                                                тащить
                                            </label>
                                            <label className={styles.flag}>
                                                <input
                                                    type="checkbox"
                                                    checked={cell?.highlighted ?? false}
                                                    onChange={(e) => updateCellFlag(axis, aspect, { highlighted: e.target.checked })}
                                                />
                                                подсветить
                                            </label>
                                        </td>
                                    );
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
                <p className={styles.hint}>
                    «Тащить» — в ячейку можно перетащить предложение у ученика; «Подсветить» — подсказка-выделение.
                </p>
            </div>
            {section.sentences.map((sentence, index) => (
                <LessonEditorRow
                    key={sentence.id}
                    onRemove={() => {
                        const answers = { ...section.answers };
                        delete answers[sentence.id];
                        onChange({ ...section, sentences: section.sentences.filter((_, i) => i !== index), answers });
                    }}
                >
                    <BaseInputText
                        label={`Предложение ${index + 1}`}
                        isRequired
                        value={sentence.text}
                        onChange={(e) => updateSentence(index, { text: e.target.value })}
                        placeholder="She writes letters every week."
                    />
                    <BaseInputText
                        label="Жирный фрагмент (необязательно)"
                        value={sentence.emphasis ?? ''}
                        onChange={(e) => updateSentence(index, { emphasis: e.target.value })}
                        placeholder="writes"
                    />
                    <BaseSelectSingle
                        label="Правильная ячейка"
                        options={cellOptions}
                        value={
                            section.answers[sentence.id]
                                ? cellKey(section.answers[sentence.id].axis, section.answers[sentence.id].aspect)
                                : ''
                        }
                        onChange={(value) => {
                            const [axis, aspect] = value.split('/');
                            if (axis && aspect) {
                                onChange({
                                    ...section,
                                    answers: {
                                        ...section.answers,
                                        [sentence.id]: { axis: axis as TenseAxis, aspect: aspect as TenseAspect },
                                    },
                                });
                            }
                        }}
                        isClearable={false}
                    />
                </LessonEditorRow>
            ))}
            <LessonEditorAddButton onClick={() => {
                const id = `t${section.sentences.length + 1}`;
                const first = droppableCells[0];
                onChange({
                    ...section,
                    sentences: [...section.sentences, { id, text: '' }],
                    answers: first
                        ? { ...section.answers, [id]: { axis: first.axis, aspect: first.aspect } }
                        : section.answers,
                });
            }}
            >
                + Добавить предложение
            </LessonEditorAddButton>
        </div>
    );
}
