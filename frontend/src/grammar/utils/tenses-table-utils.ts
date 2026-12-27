import { TENSE_CELLS } from '@/grammar/data';
import type { TenseAspect, TenseAxis, TenseCell, TensesTableHighlight } from '@/grammar/types';

// Чистые функции таблицы времён: поиск ячейки по позиции и проверка подсветки.

/** Ячейка таблицы по оси и аспекту; для несуществующей пары — null. */
export function findTenseCell(axis: TenseAxis, aspect: TenseAspect): TenseCell | null {
    return TENSE_CELLS.find((cell) => cell.axis === axis && cell.aspect === aspect) ?? null;
}

/** Подсвечена ли ячейка: столбец целиком (kind 'axis') или конкретная ячейка (kind 'cell'). */
export function isTenseCellHighlighted(
    highlight: TensesTableHighlight | undefined,
    axis: TenseAxis,
    aspect: TenseAspect,
): boolean {
    if (!highlight) {
        return false;
    }
    if (highlight.kind === 'axis') {
        return highlight.axis === axis;
    }
    return highlight.axis === axis && highlight.aspect === aspect;
}
