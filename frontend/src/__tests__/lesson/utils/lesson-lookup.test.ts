import { getTaskIdsForEnvironment, parseLessonFromSearch } from '@/lesson/utils';

describe('getTaskIdsForEnvironment', () => {
    const idsByEnv = { dev: [2, 4, 5], prod: [19, 20, 21] };

    it('returns dev ids for a non-production environment', () => {
        expect(getTaskIdsForEnvironment(idsByEnv, false)).toStrictEqual([2, 4, 5]);
    });

    it('returns prod ids for the production environment', () => {
        expect(getTaskIdsForEnvironment(idsByEnv, true)).toStrictEqual([19, 20, 21]);
    });
});

describe('parseLessonFromSearch', () => {
    it('returns slug for a non-empty string value', () => {
        expect(parseLessonFromSearch('lesson-1-all-tenses')).toBe('lesson-1-all-tenses');
    });

    it('returns undefined for empty or whitespace-only value', () => {
        expect(parseLessonFromSearch('')).toBeUndefined();
        expect(parseLessonFromSearch('   ')).toBeUndefined();
    });

    it('returns undefined for non-string value', () => {
        expect(parseLessonFromSearch(42)).toBeUndefined();
        expect(parseLessonFromSearch(null)).toBeUndefined();
        expect(parseLessonFromSearch(undefined)).toBeUndefined();
    });
});
