import { createFileRoute, redirect } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { LessonService } from '@/lesson/services';
import { Breadcrumbs } from '@/shared/widgets/Breadcrumbs/Breadcrumbs.tsx';
import { LessonBuilderView } from '@/lesson/ui/views/LessonBuilderView/LessonBuilderView.tsx';

// Страница конструктора урока (только учитель): мета + свободный список секций контента.
// Параметр — слаг урока; деталь урока несёт lessons.content. Неизвестный слаг — на каталог.
export const Route = createFileRoute('/lesson-editor/$lessonId')({
    beforeLoad: () => {
        if (!AuthService.hasTeacherAccess()) {
            throw redirect({ to: '/courses' });
        }
    },
    loader: async ({ params }) => {
        const lesson = await LessonService.getLessonBySlug(params.lessonId);
        return { lesson };
    },
    component: LessonEditorRoute,
});

function LessonEditorRoute() {
    const { lesson } = Route.useLoaderData();
    return (
        <>
            <Breadcrumbs items={[{ label: 'Курсы', to: '/courses' }]} />
            <LessonBuilderView lesson={lesson} courseId={lesson.courseId} />
        </>
    );
}
