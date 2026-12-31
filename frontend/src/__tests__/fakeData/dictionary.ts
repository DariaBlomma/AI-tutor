import { VocabularyScope } from '@/dictionary/types';
import type { VocabularyListItem } from '@/dictionary/types';

/** Полный fake VocabularyListItem: общий словарь с уроком, назначен ученикам. */
export const fakeVocabularyListItem: VocabularyListItem = {
    id: 1,
    title: 'Unit 5 - Food & Drinks',
    scope: VocabularyScope.SHARED,
    courseId: 5,
    courseName: 'A2 Elementary',
    lessonId: 12,
    lessonTitle: 'Lesson 5: Food',
    wordCount: 45,
    studentCount: 8,
    student: null,
};
