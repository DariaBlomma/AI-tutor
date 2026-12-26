// Таблица времён: столбцы — Past / Present / Future (ось), строки — Simple / Continuous /
// Perfect / Perfect Continuous (аспект). Уровень яркости ячейки — от 1 (самая яркая) до 4.

/** Ось времени: столбец таблицы. */
export enum TenseAxis {
    PAST = 'PAST',
    PRESENT = 'PRESENT',
    FUTURE = 'FUTURE',
}

/** Аспект: строка таблицы. */
export enum TenseAspect {
    SIMPLE = 'SIMPLE',
    CONTINUOUS = 'CONTINUOUS',
    PERFECT = 'PERFECT',
    PERFECT_CONTINUOUS = 'PERFECT_CONTINUOUS',
}

/** Степень яркости ячейки: 1 — самая яркая, 4 — самая бледная. */
export enum TenseCellLevel {
    LEVEL_1 = 1,
    LEVEL_2 = 2,
    LEVEL_3 = 3,
    LEVEL_4 = 4,
}

/** Ячейка таблицы времён. */
export interface TenseCell {
    axis: TenseAxis;
    aspect: TenseAspect;
    title: string;
    level: TenseCellLevel;
}

/** Подсветка контрастным цветом: столбца целиком или одной ячейки. */
export type TensesTableHighlight =
    | { kind: 'axis'; axis: TenseAxis }
    | { kind: 'cell'; axis: TenseAxis; aspect: TenseAspect };

/** Пропсы компонента таблицы времён. */
export interface TensesTableProps {
    highlight?: TensesTableHighlight;
}
