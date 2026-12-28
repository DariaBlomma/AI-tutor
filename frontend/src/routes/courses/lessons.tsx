import { createFileRoute, redirect } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { CourseCatalogService } from '@/course/services';
import { CourseLessonsView } from '@/course/ui/views/CourseLessonsView/CourseLessonsView.tsx';

// Таб «Уроки» внутри «Курсов» (только учитель): все уроки учителя по курсам.
// Ученик уроки видит внутри своих курсов — на /courses/lessons ему нечего делать.
export const Route = createFileRoute('/courses/lessons')({
    beforeLoad: () => {
        if (!AuthService.hasTeacherAccess()) {
            throw redirect({ to: '/courses' });
        }
    },
    loader: async () => {
        const courses = await CourseCatalogService.getCatalog();
        return { courses };
    },
    component: CourseLessonsRoute,
});

function CourseLessonsRoute() {
    const { courses } = Route.useLoaderData();
    return <CourseLessonsView courses={courses} />;
}
