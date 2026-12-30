import { useMemo, useState } from 'react';
import type { DragEvent, TdHTMLAttributes } from 'react';

import { checkTenseExercise } from '@/grammar/utils';
import type { TenseCell, TenseCellPosition, TenseSentence, TensesTableExerciseProps } from '@/grammar/types';
import { GrammarTensesTable } from '@/grammar/ui/base/GrammarTensesTable/GrammarTensesTable.tsx';

import styles from './GrammarTensesTableExercise.module.scss';

// Упражнение «распредели предложения по ячейкам таблицы времён». Компонент грамматики,
// переиспользуется в уроках: данные (предложения и ответы) приходят пропсами. Тексты UI —
// на английском (правило: в английских уроках нет русского UI).
// Взаимодействие: drag & drop на десктопе и фолбэк «клик по предложению → клик по ячейке»
// (HTML5 drag не работает на тач-устройствах). «Check» — проверка на фронте:
// верное предложение слегка подсвечивается зелёным, неверное — красным (красное можно
// переставить), «Reset» очищает раскладку.
export function GrammarTensesTableExercise({
    sentences,
    answers,
    instruction,
    highlight,
    highlightCells,
    dropCells,
}: TensesTableExerciseProps) {
    const [placement, setPlacement] = useState<Record<string, TenseCellPosition>>({});
    const [results, setResults] = useState<Record<string, boolean> | null>(null);
    const [selectedId, setSelectedId] = useState<string | null>(null);

    const placedSentenceIds = useMemo(
        () => new Set(Object.keys(placement)),
        [placement],
    );
    const poolSentences = sentences.filter((sentence) => !placedSentenceIds.has(sentence.id));

    const place = (id: string, position: TenseCellPosition) => {
        setPlacement((prev) => ({ ...prev, [id]: position }));
        setResults(null);
        setSelectedId(null);
    };

    const handleReset = () => {
        setPlacement({});
        setResults(null);
        setSelectedId(null);
    };

    const handleCheck = () => {
        setResults(checkTenseExercise(placement, answers));
    };

    const handleCellDrop = (position: TenseCellPosition) => (event: DragEvent<HTMLTableCellElement>) => {
        event.preventDefault();
        const id = event.dataTransfer.getData('text/plain');
        // Защита от «чужих» дропов (например, выделенного текста): кладём только наши предложения.
        if (id && sentences.some((sentence) => sentence.id === id)) {
            place(id, position);
        }
    };

    const handleCellClick = (position: TenseCellPosition) => () => {
        if (selectedId) {
            place(selectedId, position);
        }
    };

    // Бросать можно только в ячейки осей, которые участвуют в задании (есть в ответах):
    // в упражнении на настоящие времена дроп и клик-фолбэк работают только в столбце Present.
    // dropCells сужает это до конкретных ячеек (конструктор урока задаёт их флагами droppable);
    // без него — прежнее поведение по осям ответов.
    const dropAxes = useMemo(
        () => new Set(Object.values(answers).map((answer) => answer.axis)),
        [answers],
    );
    const dropCellKeys = useMemo(
        () => (dropCells ? new Set(dropCells.map((cell) => `${cell.axis}/${cell.aspect}`)) : null),
        [dropCells],
    );

    const isCellDroppable = (cell: TenseCell): boolean => {
        if (dropCellKeys) {
            return dropCellKeys.has(`${cell.axis}/${cell.aspect}`);
        }
        return dropAxes.has(cell.axis);
    };

    const getCellProps = (cell: TenseCell): TdHTMLAttributes<HTMLTableCellElement> => {
        if (!isCellDroppable(cell)) {
            return {};
        }
        return {
            onDragOver: (event) => event.preventDefault(),
            onDrop: handleCellDrop({ axis: cell.axis, aspect: cell.aspect }),
            onClick: handleCellClick({ axis: cell.axis, aspect: cell.aspect }),
        };
    };

    // Текст предложения: emphasis выводится жирным (решающая часть сложного предложения),
    // у простых предложений выделения нет.
    const renderSentenceText = (sentence: TenseSentence) => {
        if (!sentence.emphasis) {
            return sentence.text;
        }
        const [before, ...rest] = sentence.text.split(sentence.emphasis);
        if (rest.length === 0) {
            return sentence.text;
        }
        return (
            <>
                {before}
                <strong>{sentence.emphasis}</strong>
                {rest.join(sentence.emphasis)}
            </>
        );
    };

    // Чип предложения: в ячейке после проверки — зелёный (верно) или красный (неверно).
    // Верное после проверки блокируется; клик выбирает чип для фолбэка «клик → клик».
    const renderChip = (sentence: TenseSentence, inCell: boolean) => {
        const result = results?.[sentence.id];
        const isCorrect = result === true;
        const isSelected = selectedId === sentence.id;
        const className = [
            styles.chip,
            inCell ? styles.chipInCell : '',
            isCorrect ? styles.chipCorrect : '',
            result === false && inCell ? styles.chipIncorrect : '',
            isSelected ? styles.chipSelected : '',
        ].join(' ');

        return (
            <span
                key={sentence.id}
                className={className}
                draggable={!isCorrect}
                onDragStart={(event) => {
                    event.dataTransfer.setData('text/plain', sentence.id);
                    event.dataTransfer.effectAllowed = 'move';
                }}
                onClick={(event) => {
                    event.stopPropagation();
                    if (isCorrect) {
                        return;
                    }
                    setSelectedId((prev) => (prev === sentence.id ? null : sentence.id));
                }}
            >
                {renderSentenceText(sentence)}
            </span>
        );
    };

    const renderCellContent = (cell: TenseCell) => {
        const placed = sentences.filter((sentence) => {
            const position = placement[sentence.id];
            return !!position && position.axis === cell.axis && position.aspect === cell.aspect;
        });
        if (!placed.length) {
            return null;
        }
        return <div className={styles.cellChips}>{placed.map((sentence) => renderChip(sentence, true))}</div>;
    };

    const correctCount = results ? Object.values(results).filter(Boolean).length : 0;

    return (
        <div className={styles.exercise}>
            {instruction && <p className={styles.instruction}>{instruction}</p>}
            <div className={styles.tableArea}>
                <GrammarTensesTable highlight={highlight} highlightCells={highlightCells} renderCellContent={renderCellContent} getCellProps={getCellProps} />
            </div>
            <div className={styles.pool}>
                {poolSentences.map((sentence) => renderChip(sentence, false))}
            </div>
            <div className={styles.actions}>
                <button
                    type="button"
                    className={`${styles.btn} ${styles.btnPrimary}`}
                    disabled={placedSentenceIds.size === 0}
                    onClick={handleCheck}
                >
                    Check
                </button>
                <button type="button" className={styles.btn} onClick={handleReset}>
                    Reset
                </button>
                {results && (
                    <span className={styles.status}>
                        Correct: {correctCount} of {sentences.length}.
                        {correctCount < sentences.length && ' Rearrange the red sentences and check again.'}
                    </span>
                )}
            </div>
        </div>
    );
}
