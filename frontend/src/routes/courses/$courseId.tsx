import { createFileRoute, redirect } from '@tanstack/react-router';

import { CourseCatalogService } from '@/course/services';
import type { CourseCatalogCourse } from '@/course/types';
import { CourseDetailView } from '@/course/ui/views/CourseDetailView/CourseDetailView.tsx';
import { Breadcrumbs } from '@/shared/widgets/Breadcrumbs/Breadcrumbs.tsx';

// Страница курса из БД: числовой id, уроки со справочниками (уровни, темы, типы).
// Неизвестный id или нечисловой параметр — на каталог курсов.
export const Route = createFileRoute('/courses/$courseId')({
    loader: async ({ params }) => {
        const courseId = Number(params.courseId);
        if (!Number.isInteger(courseId) || courseId <= 0) {
            throw redirect({ to: '/courses' });
        }
        const courses: CourseCatalogCourse[] = await CourseCatalogService.getCatalog();
        const course = courses.find((item) => item.id === courseId);
        if (!course) {
            throw redirect({ to: '/courses' });
        }
        return { course };
    },
    component: CourseRoute,
});

function CourseRoute() {
    const { course } = Route.useLoaderData();
    return (
        <>
            {/* Курс — текущая страница (без to), каталог — ссылка. */}
            <Breadcrumbs
                items={[{ label: 'Курсы', to: '/courses' }, { label: course.name }]}
            />
            <CourseDetailView course={course} />
        </>
    );
}
