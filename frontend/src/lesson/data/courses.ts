import type { LessonCourse } from '@/lesson/types';

// Статичный словарь курсов (MVP): каталог «Курс → Модуль → Урок».
// Контент уроков — статичные view в lesson/ui/views, связаны по id (карта в роуте).
// Id заданий банка в шаги уроков — по окружениям (data/lesson-tasks.ts).
export const COURSES: LessonCourse[] = [
    {
        id: 'a2-b1',
        title: 'A2+ — B1',
        modules: [
            {
                id: 'new-year-christmas',
                title: 'New Year and Christmas',
                lexicalTopic: 'New Year and Christmas',
                grammar: 'All tenses',
                lessons: [
                    { id: 'lesson-1-all-tenses', title: 'Lesson 1. All Tenses / Present Simple' },
                ],
            },
        ],
    },
];
