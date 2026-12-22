import { createFileRoute, redirect } from '@tanstack/react-router';
import { AuthService } from '@/auth/services/AuthService.ts';
import { TaskDetailView } from '@/task/ui/views/TaskDetailView/TaskDetailView';

// Страница просмотра задания: открывается по клику на publicId в банке заданий.
export const Route = createFileRoute('/tasks-bank/$publicId')({
    loader: async () => {
        // Весь раздел «Банк заданий» закрыт от ученика: доступ только учителю.
        // ensureSession сверяет токены со storage и обновляет их при необходимости —
        // проверка не по устаревшей копии сессии в памяти.
        if (!(await AuthService.ensureSession())) {
            throw redirect({ to: '/auth/login' });
        }
        if (!AuthService.hasTeacherAccess()) {
            throw redirect({ to: '/' });
        }
    },
    // Параметры роута передаются компоненту только через Route.useParams():
    // деструктуризация props ({ params }) даёт undefined и краш «reading 'publicId'».
    component: TaskDetailRoute,
});

function TaskDetailRoute() {
    const { publicId } = Route.useParams();
    return <TaskDetailView publicId={publicId} />;
}
