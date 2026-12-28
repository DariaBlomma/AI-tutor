import { createFileRoute, redirect } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { DictionaryListView } from '@/dictionary/ui/views/DictionaryListView/DictionaryListView.tsx';
import { STUDENT_HOMEWORK_TABS } from '@/reports/data';

// Таб «Словари» внутри «ДЗ» (ученик). Чтение словарей бэком ещё не реализовано —
// пока пустое состояние. Учителю здесь нечего делать: его словари — внутри «Курсов».
export const Route = createFileRoute('/reports/dictionaries')({
    beforeLoad: () => {
        if (AuthService.hasTeacherAccess()) {
            throw redirect({ to: '/courses/dictionaries' });
        }
    },
    component: StudentDictionariesRoute,
});

function StudentDictionariesRoute() {
    return <DictionaryListView tabs={STUDENT_HOMEWORK_TABS} />;
}
