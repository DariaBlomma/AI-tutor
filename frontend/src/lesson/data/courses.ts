import type { LessonCourse } from '@/lesson/types';

// Статичный словарь курсов (MVP): каталог «Курс → Модуль → Урок».
// Контент уроков — статичные view в lesson/ui/views, связаны по id (карта в роуте).
// publicId заданий банка в шаги уроков добавит следующий этап (docs/create-static-lessons.md).
export const COURSES: LessonCourse[] = [
    {
        id: 'demo',
        title: 'Демо-курс',
        modules: [
            {
                id: 'demo-module-1',
                title: 'Модуль 1',
                lexicalTopic: 'Знакомство',
                grammar: 'Present Simple',
                lessons: [
                    { id: 'demo-present-simple', title: 'Present Simple' },
                ],
            },
        ],
    },
    {
        id: 'a2-b1',
        title: 'A2+ — B1',
        modules: [
            {
                id: 'daily-routine',
                title: 'Daily Routine',
                lexicalTopic: 'Daily Routine',
                grammar: 'All tenses',
                lessons: [
                    { id: 'lesson-1-all-tenses', title: 'Lesson 1. All Tenses / Present Simple' },
                ],
            },
        ],
    },
];
