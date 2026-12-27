import { TenseAspect, TenseAxis } from '@/grammar/types';
import { checkTenseExercise } from '@/grammar/utils';

describe('checkTenseExercise', () => {
    const answers = {
        s1: { axis: TenseAxis.PRESENT, aspect: TenseAspect.SIMPLE },
        s2: { axis: TenseAxis.PRESENT, aspect: TenseAspect.PERFECT },
    };

    it('marks all placed sentences correct when they match the answers', () => {
        const placement = {
            s1: { axis: TenseAxis.PRESENT, aspect: TenseAspect.SIMPLE },
            s2: { axis: TenseAxis.PRESENT, aspect: TenseAspect.PERFECT },
        };
        expect(checkTenseExercise(placement, answers)).toStrictEqual({ s1: true, s2: true });
    });

    it('marks a sentence incorrect when the aspect differs', () => {
        const placement = {
            s1: { axis: TenseAxis.PRESENT, aspect: TenseAspect.CONTINUOUS },
            s2: { axis: TenseAxis.PRESENT, aspect: TenseAspect.PERFECT },
        };
        expect(checkTenseExercise(placement, answers)).toStrictEqual({ s1: false, s2: true });
    });

    it('marks a sentence incorrect when the axis differs', () => {
        const placement = {
            s1: { axis: TenseAxis.PAST, aspect: TenseAspect.SIMPLE },
            s2: { axis: TenseAxis.PRESENT, aspect: TenseAspect.PERFECT },
        };
        expect(checkTenseExercise(placement, answers)).toStrictEqual({ s1: false, s2: true });
    });

    it('marks unplaced sentences as incorrect', () => {
        const placement = {
            s1: { axis: TenseAxis.PRESENT, aspect: TenseAspect.SIMPLE },
        };
        expect(checkTenseExercise(placement, answers)).toStrictEqual({ s1: true, s2: false });
    });

    it('returns all false for an empty placement', () => {
        expect(checkTenseExercise({}, answers)).toStrictEqual({ s1: false, s2: false });
    });
});
