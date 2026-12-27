import type { ComponentType } from 'react';
import { createFileRoute, redirect } from '@tanstack/react-router';

import { LessonCatalogService } from '@/lesson/services';
import type { LessonMeta } from '@/lesson/types';
import { LessonAllTensesView } from '@/lesson/ui/views/LessonAllTensesView/LessonAllTensesView.tsx';
import { LessonPlaceholderView } from '@/lesson/ui/views/LessonPlaceholderView/LessonPlaceholderView.tsx';

// Страницы уроков: параметр — слаг урока из БД. Карта слаг → view: известный слаг рендерит
// готовую вёрстку, остальные — страницу-заглушку с формой словарика. Неизвестный слаг —
// на каталог курсов.
const LESSON_VIEWS: Record<string, ComponentType<{ lesson: LessonMeta }>> = {
    // Урок 1 («все времена») — создан в интерфейсе под названием «New Year plans and preparations».
    'new-year-plans-and-preparations': LessonAllTensesView,
    // Слаг-запас: название «Lesson 1. All Tenses / Present Simple» (если урок пересоздать).
    'lesson-1-all-tenses-present-simple': LessonAllTensesView,
};

export const Route = createFileRoute('/lessons/$lessonId')({
    loader: async ({ params }) => {
        try {
            return { lesson: await LessonCatalogService.getLessonBySlug(params.lessonId) };
        } catch (error) {
            const status = (error as { response?: { status?: number } }).response?.status;
            if (status === 404) {
                throw redirect({ to: '/courses' });
            }
            throw error;
        }
    },
    component: LessonRoute,
});

function LessonRoute() {
    const { lesson } = Route.useLoaderData();
    const LessonComponent = LESSON_VIEWS[lesson.slug];
    return LessonComponent
        ? <LessonComponent lesson={lesson} />
        : <LessonPlaceholderView lesson={lesson} />;
}
