import { createFileRoute, redirect } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { Breadcrumbs } from '@/shared/widgets/Breadcrumbs/Breadcrumbs.tsx';
import { LessonBuilderView } from '@/lesson/ui/views/LessonBuilderView/LessonBuilderView.tsx';

// Страница конструктора урока в режиме создания (только учитель): мета + свободный
// список секций контента в одном сохранении (POST /teacher/lessons). Курс — search-параметр.
interface LessonEditorNewSearch {
    courseId: number;
}

export const Route = createFileRoute('/lesson-editor/new')({
    beforeLoad: () => {
        if (!AuthService.hasTeacherAccess()) {
            throw redirect({ to: '/courses' });
        }
    },
    validateSearch: (search: Record<string, unknown>): LessonEditorNewSearch => {
        const courseId = Number(search.courseId);
        return { courseId: Number.isInteger(courseId) && courseId > 0 ? courseId : 0 };
    },
    component: LessonEditorNewRoute,
});

function LessonEditorNewRoute() {
    const { courseId } = Route.useSearch();
    if (courseId <= 0) {
        throw redirect({ to: '/courses' });
    }
    return (
        <>
            <Breadcrumbs items={[{ label: 'Курсы', to: '/courses' }]} />
            <LessonBuilderView lesson={null} courseId={courseId} />
        </>
    );
}
