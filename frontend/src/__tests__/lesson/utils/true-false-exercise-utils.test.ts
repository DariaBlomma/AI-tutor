import type { ListeningAnswer } from '@/lesson/types';
import { checkTrueFalseExercise } from '@/lesson/utils';

describe('checkTrueFalseExercise', () => {
    const answers: Record<string, ListeningAnswer> = {
        s1: { isTrue: true },
        s2: { isTrue: false },
    };

    it('marks all placed statements correct when they match the answers', () => {
        const placement = { s1: true, s2: false };
        expect(checkTrueFalseExercise(placement, answers)).toStrictEqual({ s1: true, s2: true });
    });

    it('marks a statement incorrect when the column differs', () => {
        const placement = { s1: false, s2: false };
        expect(checkTrueFalseExercise(placement, answers)).toStrictEqual({ s1: false, s2: true });
    });

    it('marks unplaced statements as incorrect', () => {
        const placement = { s1: true };
        expect(checkTrueFalseExercise(placement, answers)).toStrictEqual({ s1: true, s2: false });
    });

    it('returns all false for an empty placement', () => {
        expect(checkTrueFalseExercise({}, answers)).toStrictEqual({ s1: false, s2: false });
    });

    it('treats an unknown statement id as incorrect', () => {
        const answersWithUnknownId = { ...answers, s9: { isTrue: true } };
        const placement = { s1: true, s2: false, s9: false };
        expect(checkTrueFalseExercise(placement, answersWithUnknownId)).toStrictEqual({
            s1: true,
            s2: true,
            s9: false,
        });
    });
});
