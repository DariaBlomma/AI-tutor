import { createFileRoute, redirect } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { TeacherProfilesView } from '@/teacher/ui/views/TeacherProfilesView/TeacherProfilesView.tsx';

// Таб «Профили» раздела «Ученики» (только учитель): список учеников с личными данными.
export const Route = createFileRoute('/teacher/students/profiles')({
    beforeLoad: () => {
        if (!AuthService.hasTeacherAccess()) {
            throw redirect({ to: '/reports', search: { student: undefined } });
        }
    },
    component: TeacherProfilesRoute,
});

function TeacherProfilesRoute() {
    return <TeacherProfilesView />;
}
