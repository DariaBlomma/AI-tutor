import { createFileRoute, redirect } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { DictionaryStudentListView } from '@/dictionary/ui/views/DictionaryStudentListView/DictionaryStudentListView.tsx';
import { STUDENT_HOMEWORK_TABS } from '@/reports/data';

// Таб «Словари» внутри «ДЗ» (ученик): список словарей ученика бэком пока не отдаёт — пустое
// состояние. Учителю здесь нечего делать: его словари — внутри «Курсов».
export const Route = createFileRoute('/reports/dictionaries')({
    beforeLoad: () => {
        if (AuthService.hasTeacherAccess()) {
            // Роут списка словарей валидирует search — redirect обязан передать search
            // со всеми ключами (undefined = без фильтров).
            throw redirect({
                to: '/courses/dictionaries',
                search: { scope: undefined, courseId: undefined, studentId: undefined },
            });
        }
    },
    component: StudentDictionariesRoute,
});

function StudentDictionariesRoute() {
    return <DictionaryStudentListView tabs={STUDENT_HOMEWORK_TABS} />;
}
