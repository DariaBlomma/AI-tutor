// Таблица времён: столбцы — Past / Present / Future (ось), строки — Simple / Continuous /
// Perfect / Perfect Continuous (аспект). Уровень яркости ячейки — от 1 (самая яркая) до 4.
// Плюс упражнение «распредели предложения по ячейкам» на базе этой таблицы.

import type { ReactNode, TdHTMLAttributes } from 'react';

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

/** Позиция ячейки (для ответов и размещения предложений). */
export interface TenseCellPosition {
    axis: TenseAxis;
    aspect: TenseAspect;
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
    /** Набор подсвеченных ячеек (конструктор урока: подсвечены все drop-таргеты).
     *  Работает вместе с highlight и имеет приоритет над ним. */
    highlightCells?: TenseCellPosition[];
    /** Дополнительное содержимое внутри ячейки (например, перетащенные предложения). */
    renderCellContent?: (cell: TenseCell) => ReactNode;
    /** Атрибуты ячейки (drag & drop, клики); className компонент ставит сам. */
    getCellProps?: (cell: TenseCell) => TdHTMLAttributes<HTMLTableCellElement>;
}

/** Предложение упражнения. emphasis — необязательная подстрока, которая выводится жирным:
 *  решающая часть сложного предложения; у простого предложения её нет. */
export interface TenseSentence {
    id: string;
    text: string;
    emphasis?: string;
}

/** Пропсы упражнения «распредели предложения по ячейкам таблицы». */
export interface TensesTableExerciseProps {
    sentences: TenseSentence[];
    /** Правильная ячейка для каждого предложения (по id). */
    answers: Record<string, TenseCellPosition>;
    /** Краткая инструкция над упражнением. */
    instruction?: string;
    /** Подсветка таблицы (например, контуром выделен столбец Present). */
    highlight?: TensesTableHighlight;
    /** Набор подсвеченных ячеек (конструктор урока: подсвечены все drop-таргеты). */
    highlightCells?: TenseCellPosition[];
    /** Конкретные drop-таргеты (конструктор урока задаёт флагами droppable). Без пропса —
     *  дроп разрешён во все оси, которые участвуют в ответах (прежнее поведение). */
    dropCells?: TenseCellPosition[];
}
