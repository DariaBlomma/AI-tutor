import { VocabularyAttemptStatus, VocabularyMode, VocabularyScope } from '@/dictionary/types';
import type {
    StudentVocabularyListItem,
    VocabularyAttemptReport,
    VocabularyDetail,
    VocabularyListItem,
    VocabularyStatistics,
} from '@/dictionary/types';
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
    mode: VocabularyMode.NEW_WORDS,
    courseId: 5,
    courseName: 'A2 Elementary',
    lessonId: 12,
    lessonTitle: 'Lesson 5: Food',
    createdById: 10,
    wordCount: 2,
    students: [fakeVocabularyStudent, fakeStudentBrief],
    pendingReviewStudentIds: [],
};

/** Полный fake StudentVocabularyListItem: тот же общий словарь глазами ученика — streak 6, 7 слов по сроку. */
export const fakeStudentVocabularyListItem: StudentVocabularyListItem = {
    id: 1,
    title: 'Unit 5 - Food & Drinks',
    scope: VocabularyScope.SHARED,
    courseId: 5,
    courseName: 'A2 Elementary',
    lessonId: 12,
    lessonTitle: 'Lesson 5: Food',
    wordCount: 45,
    streak: 6,
    dueWordsCount: 7,
    activeAttemptId: null,
};

/** Полный fake VocabularyAttemptReport — выполненная попытка «Новых слов»: 3 слова, 2 верных, 4 мин 20 с. */
export const fakeVocabularyAttemptReport: VocabularyAttemptReport = {
    id: 900,
    status: VocabularyAttemptStatus.COMPLETED,
    mode: VocabularyMode.NEW_WORDS,
    startedAt: '2026-12-27T11:10:00Z',
    completedAt: '2026-12-27T11:14:20Z',
    durationSeconds: 260,
    totalWords: 3,
    correctWords: 2,
    accuracyPercent: 67,
    vocabularyId: 1,
    vocabularyTitle: 'Unit 5 - Food & Drinks',
    courseName: 'A2 Elementary',
    lessonTitle: 'Lesson 5: Food',
    words: [
        {
            sortOrder: 1,
            word: 'to be fond of',
            transcription: '[biː fɒnd ɒv]',
            translation: 'питать слабость к',
            studentAnswer: 'to be fond of',
            audioUrl: null,
            isCorrect: true,
        },
        {
            sortOrder: 2,
            word: 'make a decision',
            transcription: '[meɪk ə dɪˈsɪʒ.ən]',
            translation: 'принять решение',
            studentAnswer: 'make a decission',
            audioUrl: null,
            isCorrect: false,
        },
        {
            sortOrder: 3,
            word: 'delicious',
            transcription: '[dɪˈlɪʃ.əs]',
            translation: 'вкусный',
            studentAnswer: 'delicious',
            audioUrl: null,
            isCorrect: true,
        },
    ],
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
    createdById: 10,
    students: [fakeVocabularyStudent],
    words: fakeVocabularyWords,
};

/** Полный fake VocabularyStatistics (GET /api/vocabularies/{id}/statistics): два месяца, у Карины
 *  итоги в каждом и тренировка «Произношения» на проверке, у Ивана — одна выполненная. */
export const fakeVocabularyStatistics: VocabularyStatistics = {
    id: 1,
    title: 'Unit 5 - Food & Drinks',
    scope: VocabularyScope.SHARED,
    courseName: 'A2 Elementary',
    lessonTitle: 'Lesson 5: Food',
    wordCount: 45,
    students: [fakeVocabularyStudent, fakeStudentBrief],
    months: [
        {
            year: 2026,
            month: 12,
            students: [
                {
                    student: fakeVocabularyStudent,
                    streak: 6,
                    learnedWords: 23,
                    accuracyPercent: 81,
                    attempts: [
                        {
                            id: 901,
                            status: VocabularyAttemptStatus.COMPLETED,
                            completedAt: '2026-12-27T11:30:00Z',
                            totalWords: 12,
                            correctWords: 10,
                            accuracyPercent: 83,
                        },
                        {
                            id: 902,
                            status: VocabularyAttemptStatus.PENDING_REVIEW,
                            completedAt: '2026-12-20T09:00:00Z',
                            totalWords: 10,
                            correctWords: null,
                            accuracyPercent: null,
                        },
                    ],
                },
                {
                    student: fakeStudentBrief,
                    streak: 3,
                    learnedWords: 15,
                    accuracyPercent: 75,
                    attempts: [
                        {
                            id: 903,
                            status: VocabularyAttemptStatus.COMPLETED,
                            completedAt: '2026-12-29T18:00:00Z',
                            totalWords: 8,
                            correctWords: 6,
                            accuracyPercent: 75,
                        },
                    ],
                },
            ],
        },
        {
            year: 2026,
            month: 11,
            students: [
                {
                    student: fakeVocabularyStudent,
                    streak: 6,
                    learnedWords: 23,
                    accuracyPercent: 81,
                    attempts: [
                        {
                            id: 900,
                            status: VocabularyAttemptStatus.COMPLETED,
                            completedAt: '2026-11-28T10:00:00Z',
                            totalWords: 10,
                            correctWords: 7,
                            accuracyPercent: 70,
                        },
                    ],
                },
            ],
        },
    ],
};
