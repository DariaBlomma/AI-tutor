import { createFileRoute, redirect } from '@tanstack/react-router';

import { COURSES } from '@/lesson/data';
import { LessonCourseView } from '@/lesson/ui/views/LessonCourseView/LessonCourseView.tsx';

// Страница курса: модули и уроки статичного словаря. Неизвестный id — на каталог курсов.
export const Route = createFileRoute('/courses/$courseId')({
    loader: async ({ params }) => {
        if (!COURSES.some((course) => course.id === params.courseId)) {
            throw redirect({ to: '/courses' });
        }
        return { courseId: params.courseId };
    },
    component: LessonCourseRoute,
});

function LessonCourseRoute() {
    const { courseId } = Route.useParams();
    return <LessonCourseView courseId={courseId} />;
}
