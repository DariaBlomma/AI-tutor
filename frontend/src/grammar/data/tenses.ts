import {
    TenseAspect,
    TenseAxis,
    TenseCellLevel,
} from '@/grammar/types';
import type { TenseCell } from '@/grammar/types';

// Статичные данные таблицы времён. Столбцы — оси (Past, Present, Future),
// строки — аспекты (Simple, Continuous, Perfect, Perfect Continuous).
// Уровни яркости (1 — самая яркая):
//   1 — все Simple и Present Continuous;
//   2 — Past Continuous, Present Perfect;
//   3 — Future Continuous, Past Perfect, Present Perfect Continuous;
//   4 — Future Perfect, Future Perfect Continuous.

/** Порядок столбцов (слева направо). */
export const TENSE_AXES: TenseAxis[] = [TenseAxis.PAST, TenseAxis.PRESENT, TenseAxis.FUTURE];

/** Порядок строк (сверху вниз). */
export const TENSE_ASPECTS: TenseAspect[] = [
    TenseAspect.SIMPLE,
    TenseAspect.CONTINUOUS,
    TenseAspect.PERFECT,
    TenseAspect.PERFECT_CONTINUOUS,
];

/** Подписи столбцов. */
export const TENSE_AXIS_LABELS: Record<TenseAxis, string> = {
    [TenseAxis.PAST]: 'Past',
    [TenseAxis.PRESENT]: 'Present',
    [TenseAxis.FUTURE]: 'Future',
};

/** Подписи строк. */
export const TENSE_ASPECT_LABELS: Record<TenseAspect, string> = {
    [TenseAspect.SIMPLE]: 'Simple',
    [TenseAspect.CONTINUOUS]: 'Continuous',
    [TenseAspect.PERFECT]: 'Perfect',
    [TenseAspect.PERFECT_CONTINUOUS]: 'Perfect Continuous',
};

/** Все 12 ячеек таблицы. */
export const TENSE_CELLS: TenseCell[] = [
    { axis: TenseAxis.PAST, aspect: TenseAspect.SIMPLE, title: 'Past Simple', level: TenseCellLevel.LEVEL_1 },
    { axis: TenseAxis.PRESENT, aspect: TenseAspect.SIMPLE, title: 'Present Simple', level: TenseCellLevel.LEVEL_1 },
    { axis: TenseAxis.FUTURE, aspect: TenseAspect.SIMPLE, title: 'Future Simple', level: TenseCellLevel.LEVEL_1 },

    { axis: TenseAxis.PAST, aspect: TenseAspect.CONTINUOUS, title: 'Past Continuous', level: TenseCellLevel.LEVEL_2 },
    { axis: TenseAxis.PRESENT, aspect: TenseAspect.CONTINUOUS, title: 'Present Continuous', level: TenseCellLevel.LEVEL_1 },
    { axis: TenseAxis.FUTURE, aspect: TenseAspect.CONTINUOUS, title: 'Future Continuous', level: TenseCellLevel.LEVEL_3 },

    { axis: TenseAxis.PAST, aspect: TenseAspect.PERFECT, title: 'Past Perfect', level: TenseCellLevel.LEVEL_3 },
    { axis: TenseAxis.PRESENT, aspect: TenseAspect.PERFECT, title: 'Present Perfect', level: TenseCellLevel.LEVEL_2 },
    { axis: TenseAxis.FUTURE, aspect: TenseAspect.PERFECT, title: 'Future Perfect', level: TenseCellLevel.LEVEL_4 },

    { axis: TenseAxis.PAST, aspect: TenseAspect.PERFECT_CONTINUOUS, title: 'Past Perfect Continuous', level: TenseCellLevel.LEVEL_3 },
    { axis: TenseAxis.PRESENT, aspect: TenseAspect.PERFECT_CONTINUOUS, title: 'Present Perfect Continuous', level: TenseCellLevel.LEVEL_3 },
    { axis: TenseAxis.FUTURE, aspect: TenseAspect.PERFECT_CONTINUOUS, title: 'Future Perfect Continuous', level: TenseCellLevel.LEVEL_4 },
];
