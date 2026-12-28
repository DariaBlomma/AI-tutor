import { createFileRoute, redirect } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { parseStudentSearchParam } from '@/reports/utils';
import { TeacherReportsView } from '@/teacher/ui/views/TeacherReportsView/TeacherReportsView.tsx';

// Таб «Отчеты» раздела «Ученики» (только учитель): назначения и сводка выбранного ученика.
// Выбор ученика живёт в URL (?student=): возврат «К отчётам» со страницы работы и смена таба
// его не сбрасывают. Остальные фильтры (статус, даты, вариант, страница) — локальные.
export const Route = createFileRoute('/teacher/students/reports')({
    beforeLoad: () => {
        if (!AuthService.hasTeacherAccess()) {
            throw redirect({ to: '/reports', search: { student: undefined } });
        }
    },
    component: TeacherReportsRoute,
    validateSearch: (search: Record<string, unknown>) => ({
        student: parseStudentSearchParam(search.student),
    }),
});

function TeacherReportsRoute() {
    return <TeacherReportsView />;
}
