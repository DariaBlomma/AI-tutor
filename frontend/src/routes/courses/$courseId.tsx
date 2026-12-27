import { createFileRoute, redirect } from '@tanstack/react-router';

import { LessonCatalogService } from '@/lesson/services';
import type { LessonCatalogCourse } from '@/lesson/types';
import { LessonCourseView } from '@/lesson/ui/views/LessonCourseView/LessonCourseView.tsx';

// Страница курса из БД: числовой id, уроки со справочниками (уровни, темы, типы).
// Неизвестный id или нечисловой параметр — на каталог курсов.
export const Route = createFileRoute('/courses/$courseId')({
    loader: async ({ params }) => {
        const courseId = Number(params.courseId);
        if (!Number.isInteger(courseId) || courseId <= 0) {
            throw redirect({ to: '/courses' });
        }
        const courses: LessonCatalogCourse[] = await LessonCatalogService.getCatalog();
        const course = courses.find((item) => item.id === courseId);
        if (!course) {
            throw redirect({ to: '/courses' });
        }
        return { course };
    },
    component: LessonCourseRoute,
});

function LessonCourseRoute() {
    const { course } = Route.useLoaderData();
    return <LessonCourseView course={course} />;
}
