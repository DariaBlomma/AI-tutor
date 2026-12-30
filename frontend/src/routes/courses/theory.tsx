import { createFileRoute, redirect } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { LessonTheoryListView } from '@/lesson/ui/views/LessonTheoryListView/LessonTheoryListView.tsx';

// Таб «Теория» внутри «Курсов» (только учитель): библиотека переиспользуемых
// блоков теории, на которые ссылаются уроки (секция THEORY контента урока).
export const Route = createFileRoute('/courses/theory')({
    beforeLoad: () => {
        if (!AuthService.hasTeacherAccess()) {
            throw redirect({ to: '/courses' });
        }
    },
    component: TheoryRoute,
});

function TheoryRoute() {
    return <LessonTheoryListView />;
}
