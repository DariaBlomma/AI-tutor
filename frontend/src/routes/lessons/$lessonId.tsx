import type { ComponentType } from 'react';
import { createFileRoute, redirect } from '@tanstack/react-router';

import { LessonAllTensesView } from '@/lesson/ui/views/LessonAllTensesView/LessonAllTensesView.tsx';
import { LessonDemoView } from '@/lesson/ui/views/LessonDemoView/LessonDemoView.tsx';

// Страницы уроков — статичные view, карта id → view (контент и шаги-задания — этапы 2–4
// плана docs/create-static-lessons.md). Неизвестный id — на каталог курсов.
const LESSON_VIEWS: Record<string, ComponentType> = {
    'demo-present-simple': LessonDemoView,
    'lesson-1-all-tenses': LessonAllTensesView,
};

export const Route = createFileRoute('/lessons/$lessonId')({
    loader: async ({ params }) => {
        if (!LESSON_VIEWS[params.lessonId]) {
            throw redirect({ to: '/courses' });
        }
        return { lessonId: params.lessonId };
    },
    component: LessonRoute,
});

function LessonRoute() {
    const { lessonId } = Route.useParams();
    const LessonComponent = LESSON_VIEWS[lessonId];
    if (!LessonComponent) {
        return null;
    }
    return <LessonComponent />;
}
