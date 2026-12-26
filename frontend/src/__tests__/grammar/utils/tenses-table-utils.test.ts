import { TENSE_AXES, TENSE_ASPECTS } from '@/grammar/data';
import { TenseAspect, TenseAxis, TenseCellLevel } from '@/grammar/types';
import { findTenseCell, isTenseCellHighlighted } from '@/grammar/utils/tenses-table-utils';

describe('findTenseCell', () => {
    it('returns the cell for a valid axis and aspect', () => {
        expect(findTenseCell(TenseAxis.PRESENT, TenseAspect.SIMPLE)).toStrictEqual({
            axis: TenseAxis.PRESENT,
            aspect: TenseAspect.SIMPLE,
            title: 'Present Simple',
            level: TenseCellLevel.LEVEL_1,
        });
        expect(findTenseCell(TenseAxis.FUTURE, TenseAspect.PERFECT)?.level).toBe(TenseCellLevel.LEVEL_4);
        expect(findTenseCell(TenseAxis.PAST, TenseAspect.CONTINUOUS)?.level).toBe(TenseCellLevel.LEVEL_2);
        expect(findTenseCell(TenseAxis.PRESENT, TenseAspect.PERFECT)?.level).toBe(TenseCellLevel.LEVEL_2);
    });

    it('finds a cell for every axis and aspect pair (12 cells, no gaps)', () => {
        for (const axis of TENSE_AXES) {
            for (const aspect of TENSE_ASPECTS) {
                expect(findTenseCell(axis, aspect)).not.toBeNull();
            }
        }
    });
});

describe('isTenseCellHighlighted', () => {
    const axis = TenseAxis.PRESENT;

    it('returns false without highlight', () => {
        expect(isTenseCellHighlighted(undefined, axis, TenseAspect.SIMPLE)).toBe(false);
    });

    it('highlights the whole axis column for kind "axis"', () => {
        const highlight = { kind: 'axis', axis } as const;
        for (const aspect of TENSE_ASPECTS) {
            expect(isTenseCellHighlighted(highlight, axis, aspect)).toBe(true);
        }
        expect(isTenseCellHighlighted(highlight, TenseAxis.PAST, TenseAspect.SIMPLE)).toBe(false);
        expect(isTenseCellHighlighted(highlight, TenseAxis.FUTURE, TenseAspect.PERFECT)).toBe(false);
    });

    it('highlights only the exact cell for kind "cell"', () => {
        const highlight = { kind: 'cell', axis, aspect: TenseAspect.PERFECT } as const;
        expect(isTenseCellHighlighted(highlight, axis, TenseAspect.PERFECT)).toBe(true);
        expect(isTenseCellHighlighted(highlight, axis, TenseAspect.SIMPLE)).toBe(false);
        expect(isTenseCellHighlighted(highlight, TenseAxis.PAST, TenseAspect.PERFECT)).toBe(false);
    });
});
