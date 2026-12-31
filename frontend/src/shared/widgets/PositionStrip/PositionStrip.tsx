import styles from './PositionStrip.module.scss';

/** Состояние ячейки-цифры полосы пунктов. */
export type PositionStripCellState = 'default' | 'done' | 'failed' | 'current' | 'correct' | 'incorrect';

/** Ячейка полосы: цифра/подпись, состояние и пометка (✓ у решённого, ✗ у проваленного). */
export interface PositionStripCell {
    key: string | number;
    label: string;
    state?: PositionStripCellState;
    mark?: string;
}

/** Пропсы полосы цифр пунктов: одинаковая в прохождении задания и в прохождении словаря. */
export interface PositionStripProps {
    cells: ReadonlyArray<PositionStripCell>;
}

/** Соответствие состояния ячейки CSS-классу модуля. */
const STATE_CLASS: Record<PositionStripCellState, string> = {
    default: '',
    done: styles.done,
    failed: styles.failed,
    current: styles.current,
    correct: styles.correct,
    incorrect: styles.incorrect,
};

/**
 * Полоса цифр пунктов над карточкой текущего пункта: пройденные — зелёные, с ошибкой — красные,
 * текущая — выделена; одинаковая для задания (StudentWorkExecutionView) и словаря.
 */
export function PositionStrip({ cells }: PositionStripProps) {
    return (
        <div className={styles.strip}>
            {cells.map((cell) => (
                <div key={cell.key} className={`${styles.cell} ${STATE_CLASS[cell.state ?? 'default']}`}>
                    {cell.label}
                    {cell.mark && <span className={styles.mark}>{cell.mark}</span>}
                </div>
            ))}
        </div>
    );
}
