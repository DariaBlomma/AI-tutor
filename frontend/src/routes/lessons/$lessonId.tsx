import type { ComponentType } from 'react';
import { createFileRoute, redirect } from '@tanstack/react-router';

import { CourseCatalogService } from '@/course/services';
import type { CourseCatalogCourse } from '@/course/types';
import type { LessonMeta } from '@/lesson/types';
import { Breadcrumbs } from '@/shared/widgets/Breadcrumbs/Breadcrumbs.tsx';
import { LessonAllTensesView } from '@/lesson/ui/views/LessonAllTensesView/LessonAllTensesView.tsx';
import { LessonTraditionVsRelaxationView } from '@/lesson/ui/views/LessonTraditionVsRelaxationView/LessonTraditionVsRelaxationView.tsx';
import { LessonSvyatkiKolyadkiView } from '@/lesson/ui/views/LessonSvyatkiKolyadkiView/LessonSvyatkiKolyadkiView.tsx';
import { LessonPlaceholderView } from '@/lesson/ui/views/LessonPlaceholderView/LessonPlaceholderView.tsx';

// Страницы уроков: параметр — слаг урока из БД. Карта слаг → view: известный слаг рендерит
// готовую вёрстку, остальные — страницу-заглушку с формой словарика. Неизвестный слаг —
// на каталог курсов. Курс для хлебных крошок берём из каталога тем же запросом.
const LESSON_VIEWS: Record<string, ComponentType<{ lesson: LessonMeta }>> = {
    // Урок 1 («все времена») — создан в интерфейсе под названием «New Year plans and preparations».
    'new-year-plans-and-preparations': LessonAllTensesView,
    // Слаг-запас: название «Lesson 1. All Tenses / Present Simple» (если урок пересоздать).
    'lesson-1-all-tenses-present-simple': LessonAllTensesView,
    // Урок 2 «New Year: Tradition vs Relaxation».
    'new-year-tradition-vs-relaxation': LessonTraditionVsRelaxationView,
    // Урок 3 курса ЕГЭ «New Year Holidays: The Russian "Boxing Day": Svyatki and Kolyadki».
    'new-year-holidays-the-russian-boxing-day-svyatki-and-kolyadki': LessonSvyatkiKolyadkiView,
};

interface LessonPageData {
    lesson: LessonMeta;
    course: CourseCatalogCourse;
}

export const Route = createFileRoute('/lessons/$lessonId')({
    loader: async ({ params }): Promise<LessonPageData> => {
        const courses = await CourseCatalogService.getCatalog();
        const course = courses.find((item) =>
            item.lessons.some((lesson) => lesson.slug === params.lessonId),
        );
        const lesson = course?.lessons.find((item) => item.slug === params.lessonId);
        if (!course || !lesson) {
            throw redirect({ to: '/courses' });
        }
        return { lesson, course };
    },
    component: LessonRoute,
});

function LessonRoute() {
    const { lesson, course } = Route.useLoaderData();
    const LessonComponent = LESSON_VIEWS[lesson.slug];

    return (
        <>
            <Breadcrumbs
                items={[
                    { label: 'Курсы', to: '/courses' },
                    { label: course.name, to: `/courses/${course.id}` },
                ]}
            />
            {LessonComponent ? <LessonComponent lesson={lesson} /> : <LessonPlaceholderView lesson={lesson} />}
        </>
    );
}
