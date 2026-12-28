import { createFileRoute, redirect } from '@tanstack/react-router';

// Вход в раздел «Ученики» — на первый таб («Отчеты»).
export const Route = createFileRoute('/teacher/students/')({
    beforeLoad: () => {
        throw redirect({ to: '/teacher/students/reports', search: { student: undefined } });
    },
});
