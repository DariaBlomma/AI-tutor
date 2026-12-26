import { TENSE_ASPECTS, TENSE_ASPECT_LABELS, TENSE_AXES, TENSE_AXIS_LABELS } from '@/grammar/data';
import { findTenseCell, isTenseCellHighlighted } from '@/grammar/utils';
import type { TenseAspect, TenseAxis, TensesTableProps } from '@/grammar/types';

import styles from './TensesTable.module.scss';

// Таблица времён: столбцы — Past / Present / Future, строки — Simple / Continuous /
// Perfect / Perfect Continuous. У каждой ячейки свой уровень яркости (1 — самая яркая).
// Пропс highlight подсвечивает контрастным цветом столбец (kind 'axis') или одну ячейку
// (kind 'cell'). Блок грамматики: живёт в модуле grammar, визуально используется в уроках.
export function TensesTable({ highlight }: TensesTableProps) {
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
                            <th className={styles.headCell}>{TENSE_ASPECT_LABELS[aspect]}</th>
                            {TENSE_AXES.map((axis: TenseAxis) => {
                                const cell = findTenseCell(axis, aspect);
                                if (!cell) {
                                    return null;
                                }
                                const highlighted = isTenseCellHighlighted(highlight, axis, aspect);
                                return (
                                    <td
                                        key={axis}
                                        className={[
                                            styles.cell,
                                            styles[`level${cell.level}`],
                                            highlighted ? styles.highlighted : '',
                                        ].join(' ')}
                                    >
                                        {cell.title}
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
