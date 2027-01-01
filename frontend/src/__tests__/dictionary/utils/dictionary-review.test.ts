import { fakeVocabularyListItem } from '@/__tests__/fakeData';
import { VocabularyMode, VocabularyScope } from '@/dictionary/types';
import { getDictionaryReviewButtonState } from '@/dictionary/utils';

const pronunciation = (overrides: Partial<typeof fakeVocabularyListItem> = {}) => ({
    ...fakeVocabularyListItem,
    mode: VocabularyMode.PRONUNCIATION,
    students: [{ ...fakeVocabularyListItem.students[0] }],
    pendingReviewStudentIds: [7],
    ...overrides,
});

describe('getDictionaryReviewButtonState', () => {
    it('is disabled for non-pronunciation dictionaries', () => {
        expect(getDictionaryReviewButtonState(fakeVocabularyListItem, undefined))
            .toStrictEqual({ isDisabled: true, needsStudent: false });
    });

    it('checks the selected student of any dictionary', () => {
        expect(getDictionaryReviewButtonState(pronunciation(), 7))
            .toStrictEqual({ isDisabled: false, needsStudent: false });
        expect(getDictionaryReviewButtonState(pronunciation(), 8).isDisabled).toBe(true);
    });

    it('lets an individual dictionary be reviewed without the student filter', () => {
        const item = pronunciation({ scope: VocabularyScope.INDIVIDUAL });
        expect(getDictionaryReviewButtonState(item, undefined))
            .toStrictEqual({ isDisabled: false, needsStudent: false });
        expect(getDictionaryReviewButtonState(
            { ...item, pendingReviewStudentIds: [] }, undefined,
        ).isDisabled).toBe(true);
    });

    it('stays enabled for a shared dictionary without a student, asking to pick one by popup', () => {
        expect(getDictionaryReviewButtonState(pronunciation(), undefined))
            .toStrictEqual({ isDisabled: false, needsStudent: true });
        expect(getDictionaryReviewButtonState(pronunciation({ pendingReviewStudentIds: [] }), undefined))
            .toStrictEqual({ isDisabled: true, needsStudent: false });
    });
});
