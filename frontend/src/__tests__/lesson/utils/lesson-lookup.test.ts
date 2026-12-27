import { getLessonById, getTaskIdsForEnvironment } from '@/lesson/utils';

describe('getLessonById', () => {
    it('returns lesson meta from the static courses dictionary', () => {
        expect(getLessonById('lesson-1-all-tenses')).toStrictEqual({
            id: 'lesson-1-all-tenses',
            title: 'Lesson 1. All Tenses / Present Simple',
        });
    });

    it('returns null for unknown lesson id', () => {
        expect(getLessonById('unknown-lesson')).toBeNull();
    });

    it('returns null for empty id', () => {
        expect(getLessonById('')).toBeNull();
    });
});

describe('getTaskIdsForEnvironment', () => {
    const idsByEnv = { dev: [2, 4, 5], prod: [19, 20, 21] };

    it('returns dev ids for a non-production environment', () => {
        expect(getTaskIdsForEnvironment(idsByEnv, false)).toStrictEqual([2, 4, 5]);
    });

    it('returns prod ids for the production environment', () => {
        expect(getTaskIdsForEnvironment(idsByEnv, true)).toStrictEqual([19, 20, 21]);
    });
});
