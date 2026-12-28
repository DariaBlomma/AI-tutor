import { createFileRoute, redirect } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { COURSE_SECTION_TABS } from '@/course/data';
import { DictionaryListView } from '@/dictionary/ui/views/DictionaryListView/DictionaryListView.tsx';

// Таб «Словари» внутри «Курсов» (учитель). Чтение словарей бэком ещё не реализовано —
// пока пустое состояние.
export const Route = createFileRoute('/courses/dictionaries')({
    beforeLoad: () => {
        if (!AuthService.hasTeacherAccess()) {
            throw redirect({ to: '/courses' });
        }
    },
    component: CourseDictionariesRoute,
});

function CourseDictionariesRoute() {
    return <DictionaryListView tabs={COURSE_SECTION_TABS} />;
}
