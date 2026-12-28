import { useMemo, useState } from 'react';
import type { DragEvent } from 'react';

import type {
    LessonTrueFalseExerciseProps,
    ListeningStatement,
} from '@/lesson/types';
import { checkTrueFalseExercise } from '@/lesson/utils';

import styles from './LessonTrueFalseExercise.module.scss';

// Упражнение Listening «распредели утверждения по колонкам True/False». Взаимодействие —
// drag & drop как в упражнении грамматики (GrammarTensesTableExercise): HTML5 drag на
// десктопе и фолбэк «клик по утверждению → клик по колонке» (HTML5 drag не работает на
// тач-устройствах). «Check» — верное утверждение зелёное и блокируется, неверное —
// красное и переставляется, после любой перестановки результаты сбрасываются;
// «Reset» очищает раскладку. Данные (утверждения и ответы) приходят пропсами.
export function LessonTrueFalseExercise({ instruction, statements, answers }: LessonTrueFalseExerciseProps) {
    const [placement, setPlacement] = useState<Record<string, boolean>>({});
    const [results, setResults] = useState<Record<string, boolean> | null>(null);
    const [selectedId, setSelectedId] = useState<string | null>(null);

    const placedStatementIds = useMemo(
        () => new Set(Object.keys(placement)),
        [placement],
    );
    const poolStatements = statements.filter((statement) => !placedStatementIds.has(statement.id));

    const place = (id: string, isTrue: boolean) => {
        setPlacement((prev) => ({ ...prev, [id]: isTrue }));
        setResults(null);
        setSelectedId(null);
    };

    const handleReset = () => {
        setPlacement({});
        setResults(null);
        setSelectedId(null);
    };

    const handleCheck = () => {
        setResults(checkTrueFalseExercise(placement, answers));
    };

    const handleColumnDrop = (isTrue: boolean) => (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        const id = event.dataTransfer.getData('text/plain');
        // Защита от «чужих» дропов (например, выделенного текста): кладём только наши утверждения.
        if (id && statements.some((statement) => statement.id === id)) {
            place(id, isTrue);
        }
    };

    const handleColumnClick = (isTrue: boolean) => () => {
        if (selectedId) {
            place(selectedId, isTrue);
        }
    };

    // Чип утверждения: в колонке после проверки — зелёный (верно) или красный (неверно).
    // Верное после проверки блокируется; клик выбирает чип для фолбэка «клик → клик».
    const renderChip = (statement: ListeningStatement, inColumn: boolean) => {
        const result = results?.[statement.id];
        const isCorrect = result === true;
        const isSelected = selectedId === statement.id;
        const className = [
            styles.chip,
            inColumn ? styles.chipInColumn : '',
            isCorrect ? styles.chipCorrect : '',
            result === false && inColumn ? styles.chipIncorrect : '',
            isSelected ? styles.chipSelected : '',
        ].join(' ');

        return (
            <span
                key={statement.id}
                className={className}
                draggable={!isCorrect}
                onDragStart={(event) => {
                    event.dataTransfer.setData('text/plain', statement.id);
                    event.dataTransfer.effectAllowed = 'move';
                }}
                onClick={(event) => {
                    event.stopPropagation();
                    if (isCorrect) {
                        return;
                    }
                    setSelectedId((prev) => (prev === statement.id ? null : statement.id));
                }}
            >
                {statement.text}
            </span>
        );
    };

    const renderColumn = (title: string, isTrue: boolean) => (
        <div
            className={styles.column}
            onDragOver={(event) => event.preventDefault()}
            onDrop={handleColumnDrop(isTrue)}
            onClick={handleColumnClick(isTrue)}
        >
            <h3 className={styles.columnHeader}>{title}</h3>
            <div className={styles.columnChips}>
                {statements.filter((statement) => placement[statement.id] === isTrue).map((statement) => renderChip(statement, true))}
            </div>
        </div>
    );

    const correctCount = results ? Object.values(results).filter(Boolean).length : 0;

    return (
        <div className={styles.exercise}>
            {instruction && <p className={styles.instruction}>{instruction}</p>}
            <div className={styles.columns}>
                {renderColumn('True', true)}
                {renderColumn('False', false)}
            </div>
            <div className={styles.pool}>
                {poolStatements.map((statement) => renderChip(statement, false))}
            </div>
            <div className={styles.actions}>
                <button
                    type="button"
                    className={`${styles.btn} ${styles.btnPrimary}`}
                    disabled={placedStatementIds.size === 0}
                    onClick={handleCheck}
                >
                    Check
                </button>
                <button type="button" className={styles.btn} onClick={handleReset}>
                    Reset
                </button>
                {results && (
                    <span className={styles.status}>
                        Correct: {correctCount} of {statements.length}.
                        {correctCount < statements.length && ' Rearrange the red statements and check again.'}
                    </span>
                )}
            </div>
        </div>
    );
}
