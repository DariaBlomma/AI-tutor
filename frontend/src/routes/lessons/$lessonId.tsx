import type { ComponentType } from 'react';
import { createFileRoute, redirect } from '@tanstack/react-router';

import { CourseCatalogService } from '@/course/services';
import { LessonService } from '@/lesson/services';
import type { LessonDetail } from '@/lesson/types';
import type { CourseCatalogCourse } from '@/course/types';
import type { LessonMeta } from '@/lesson/types';
import { Breadcrumbs } from '@/shared/widgets/Breadcrumbs/Breadcrumbs.tsx';
import { LessonAllTensesView } from '@/lesson/ui/views/LessonAllTensesView/LessonAllTensesView.tsx';
import { LessonTraditionVsRelaxationView } from '@/lesson/ui/views/LessonTraditionVsRelaxationView/LessonTraditionVsRelaxationView.tsx';
import { LessonSvyatkiKolyadkiView } from '@/lesson/ui/views/LessonSvyatkiKolyadkiView/LessonSvyatkiKolyadkiView.tsx';
import { LessonPlaceholderView } from '@/lesson/ui/views/LessonPlaceholderView/LessonPlaceholderView.tsx';
import { LessonRendererView } from '@/lesson/ui/views/LessonRendererView/LessonRendererView.tsx';
import { parseLessonContent } from '@/lesson/utils';

// Страницы уроков: параметр — слаг урока из БД. Урок с контентом (собран в конструкторе)
// рендерится универсальным рендерером; без контента — карта слаг → view: известный слаг
// рендерит готовую хардкод-вьюху (до пересборки урока), остальные — страницу-заглушку.
// Неизвестный слаг — на каталог курсов. courseId нужен вьюхам для формы словарика
// (ученики берутся из курса урока); у renderer'а он есть в LessonDetail.
const LESSON_VIEWS: Record<string, ComponentType<{ lesson: LessonMeta; courseId: number }>> = {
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
    lesson: LessonDetail;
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
        // Деталь урока несёт контент секций (lessons.content); в списке каталога его нет.
        const detail = await LessonService.getLessonBySlug(params.lessonId);
        return { lesson: detail, course };
    },
    component: LessonRoute,
});

function LessonRoute() {
    const { lesson, course } = Route.useLoaderData();
    const content = parseLessonContent(lesson.content);
    if (content) {
        return (
            <>
                <Breadcrumbs
                    items={[
                        { label: 'Курсы', to: '/courses' },
                        { label: course.name, to: `/courses/${course.id}` },
                    ]}
                />
                <LessonRendererView lesson={lesson} content={content} />
            </>
        );
    }

    const LessonComponent = LESSON_VIEWS[lesson.slug];
    return (
        <>
            <Breadcrumbs
                items={[
                    { label: 'Курсы', to: '/courses' },
                    { label: course.name, to: `/courses/${course.id}` },
                ]}
            />
            {LessonComponent
                ? <LessonComponent lesson={lesson} courseId={course.id} />
                : <LessonPlaceholderView lesson={lesson} courseId={course.id} />}
        </>
    );
}
