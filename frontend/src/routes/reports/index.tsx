import { createFileRoute, redirect } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { ReportsTaskView } from '@/reports/ui/views/ReportsTaskView/ReportsTaskView';
import { parseStudentSearchParam } from '@/reports/utils';

// ДЗ ученика (табы Задания/Словари). Учительские отчёты переехали внутрь «Учеников» —
// учителя (с сохранённым ?student=) перенаправляем на /teacher/students/reports.
export const Route = createFileRoute('/reports/')({
    beforeLoad: ({ search }) => {
        if (AuthService.hasTeacherAccess()) {
            throw redirect({ to: '/teacher/students/reports', search: { student: search.student } });
        }
    },
    component: ReportsTaskView,
    validateSearch: (search: Record<string, unknown>) => ({
        student: parseStudentSearchParam(search.student),
    }),
});
