import { TENSE_ASPECTS, TENSE_ASPECT_LABELS, TENSE_AXES, TENSE_AXIS_LABELS } from '@/grammar/data';
import { findTenseCell, isTenseCellHighlighted } from '@/grammar/utils';
import type { TenseAspect, TenseAxis, TensesTableProps } from '@/grammar/types';

import styles from './GrammarTensesTable.module.scss';

// Таблица времён: столбцы — Past / Present / Future, строки — Simple / Continuous /
// Perfect / Perfect Continuous. У каждой ячейки свой уровень яркости (1 — самая яркая).
// Пропс highlight подсвечивает контрастным цветом столбец (kind 'axis') или одну ячейку
// (kind 'cell'). renderCellContent/getCellProps позволяют встроить в ячейки содержимое
// упражнения (перетащенные предложения, drag & drop). Блок грамматики: живёт в модуле
// grammar, визуально используется в уроках.
const HIGHLIGHT_CELLS_SET_DEFAULT = new Set<string>();

// Таблица времён: столбцы — Past / Present / Future, строки — Simple / Continuous /
// Perfect / Perfect Continuous. У каждой ячейки свой уровень яркости (1 — самая яркая).
// Подсветка: highlight (столбец/ячейка) и/или highlightCells (набор ячеек — конструктор
// урока подсвечивает все drop-таргеты). renderCellContent/getCellProps позволяют встроить
// в ячейки содержимое упражнения (перетащенные предложения, drag & drop).
export function GrammarTensesTable({
    highlight,
    highlightCells,
    renderCellContent,
    getCellProps,
}: TensesTableProps) {
    const highlightCellsSet: Set<string> = highlightCells
        ? new Set(highlightCells.map((cell) => `${cell.axis}/${cell.aspect}`))
        : HIGHLIGHT_CELLS_SET_DEFAULT;
    return (
        <div className={styles.wrap}>
            <table className={styles.table}>
                <thead>
                    <tr>
                        <th className={styles.corner} aria-hidden="true" />
                        {TENSE_AXES.map((axis) => (
                            <th key={axis} className={styles.headCell}>
                                {TENSE_AXIS_LABELS[axis]}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {TENSE_ASPECTS.map((aspect: TenseAspect) => (
                        <tr key={aspect}>
                            <th className={`${styles.headCell} ${styles.rowHead}`}>{TENSE_ASPECT_LABELS[aspect]}</th>
                            {TENSE_AXES.map((axis: TenseAxis) => {
                                const cell = findTenseCell(axis, aspect);
                                if (!cell) {
                                    return null;
                                }
                                const highlighted = (highlightCellsSet.has(`${axis}/${aspect}`))
                                    || isTenseCellHighlighted(highlight, axis, aspect);
                                return (
                                    <td
                                        key={axis}
                                        {...getCellProps?.(cell)}
                                        className={[
                                            styles.cell,
                                            styles[`level${cell.level}`],
                                            highlighted ? styles.highlighted : '',
                                        ].join(' ')}
                                    >
                                        {cell.title}
                                        {renderCellContent?.(cell)}
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
