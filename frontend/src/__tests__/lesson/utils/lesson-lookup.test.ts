import { getLessonById } from '@/lesson/utils/lesson-lookup';

describe('getLessonById', () => {
    it('returns lesson meta from the static courses dictionary', () => {
        expect(getLessonById('lesson-1-all-tenses')).toStrictEqual({
            id: 'lesson-1-all-tenses',
            title: 'Урок 1. All tenses / Present Simple',
        });
        expect(getLessonById('demo-present-simple')).toStrictEqual({
            id: 'demo-present-simple',
            title: 'Present Simple',
        });
    });

    it('returns null for unknown lesson id', () => {
        expect(getLessonById('unknown-lesson')).toBeNull();
    });

    it('returns null for empty id', () => {
        expect(getLessonById('')).toBeNull();
    });
});
