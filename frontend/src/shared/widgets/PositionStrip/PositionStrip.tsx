import { useCallback, useEffect, useRef, useState } from 'react';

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
 * Минимальная читаемая ширина ячейки-цифры (паддинги 8×2 + две цифры). Ячейки тянутся flex'ом,
 * поэтому «не влезает» — это когда даже минимальной ширины на все не хватает: тогда хвост
 * скрывается за «…», а текущий пункт и последний остаются видимыми.
 */
const CELL_MIN_WIDTH = 34;

/**
 * Полоса цифр пунктов над карточкой текущего пункта: пройденные — зелёные, с ошибкой — красные,
 * текущая — выделена; одинаковая для задания (StudentWorkExecutionView) и словаря. Если на экране
 * не хватает места на все ячейки (обычно мобильный), хвост прячется за «…» — видимые ячейки
 * сохраняют читаемую ширину, текущий пункт не пропадает.
 */
export function PositionStrip({ cells }: PositionStripProps) {
    const stripRef = useRef<HTMLDivElement>(null);
    // Сколько первых ячеек влезает; null — измерения ещё не было или все ячейки помещаются.
    const [fitCount, setFitCount] = useState<number | null>(null);

    const measure = useCallback(() => {
        const strip = stripRef.current;
        if (!strip) {
            return;
        }
        // Пока элемент не отрисован (jsdom, первый кадр) ширина нулевая — мерить рано.
        if (strip.clientWidth === 0) {
            return;
        }
        const gap = parseFloat(getComputedStyle(strip).columnGap) || 0;
        const required = cells.length * CELL_MIN_WIDTH + (cells.length - 1) * gap;
        if (required <= strip.clientWidth + 1) {
            setFitCount(null);
            return;
        }
        // Резерв под «…» и последнюю ячейку; минимум одна ячейка остаётся.
        const reserve = 2 * CELL_MIN_WIDTH + 2 * gap;
        setFitCount(Math.max(1, Math.floor((strip.clientWidth - reserve) / (CELL_MIN_WIDTH + gap))));
    }, [cells.length]);

    useEffect(() => {
        measure();
        const strip = stripRef.current;
        if (!strip || typeof ResizeObserver === 'undefined') {
            return;
        }
        const observer = new ResizeObserver(measure);
        observer.observe(strip);
        return () => observer.disconnect();
    }, [measure]);

    let visible = cells;
    if (fitCount !== null) {
        const currentIndex = cells.findIndex((cell) => cell.state === 'current');
        const tail: PositionStripCell[] = [];
        if (currentIndex > fitCount - 1) {
            tail.push(cells[currentIndex]);
        }
        if (cells.length - 1 > Math.max(fitCount - 1, currentIndex)) {
            tail.push(cells[cells.length - 1]);
        }
        visible = [...cells.slice(0, fitCount), { key: 'ellipsis', label: '…' }, ...tail];
    }

    return (
        <div className={styles.strip} ref={stripRef}>
            {visible.map((cell) => (
                <div key={cell.key} className={`${styles.cell} ${STATE_CLASS[cell.state ?? 'default']}`}>
                    {cell.label}
                    {cell.mark && <span className={styles.mark}>{cell.mark}</span>}
                </div>
            ))}
        </div>
    );
}
