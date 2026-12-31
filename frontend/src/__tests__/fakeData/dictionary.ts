import { VocabularyMode, VocabularyScope } from '@/dictionary/types';
import type { VocabularyDetail, VocabularyListItem } from '@/dictionary/types';
import { fakeStudentBrief } from './student';

/** Полный fake StudentBrief — ученица, назначенная на словарь. */
export const fakeVocabularyStudent = {
    id: 7,
    userName: 'karina.ivanova',
    firstName: 'Karina',
    lastName: 'Ivanova',
    email: 'karina@example.com',
};

/** Полный fake VocabularyListItem: общий словарь с уроком, назначен двум ученикам, автор — учитель 10. */
export const fakeVocabularyListItem: VocabularyListItem = {
    id: 1,
    title: 'Unit 5 - Food & Drinks',
    scope: VocabularyScope.SHARED,
    courseId: 5,
    courseName: 'A2 Elementary',
    lessonId: 12,
    lessonTitle: 'Lesson 5: Food',
    createdById: 10,
    wordCount: 2,
    students: [fakeVocabularyStudent, fakeStudentBrief],
};

/** Полный fake VocabularyWordItem[] — две строки, порядок по sortOrder. */
export const fakeVocabularyWords = [
    {
        id: 501,
        word: 'to be fond of',
        transcription: '[biː fɒnd ɒv]',
        translation: 'питать слабость к',
        sortOrder: 1,
    },
    {
        id: 502,
        word: 'a glass of water',
        transcription: '[ə ɡlɑːs əv ˈwɔː.tə]',
        translation: 'стакан воды',
        sortOrder: 2,
    },
];

/** Полный fake VocabularyDetail (GET /api/vocabularies/{id}): индивидуальный словарь с уроком. */
export const fakeVocabularyDetail: VocabularyDetail = {
    id: 2,
    title: 'Pronunciation | 31.12.2026',
    scope: VocabularyScope.INDIVIDUAL,
    mode: VocabularyMode.PRONUNCIATION,
    courseId: 5,
    courseName: 'A2 Elementary',
    lessonId: 12,
    lessonTitle: 'Lesson 5: Food',
    students: [fakeVocabularyStudent],
    words: fakeVocabularyWords,
};
