import { createFileRoute, redirect } from '@tanstack/react-router';
import { TasksBankView } from '@/task/ui/views/TasksBankView/TasksBankView';
import { AuthService } from '@/auth/services/AuthService.ts';

export const Route = createFileRoute('/tasks-bank/')({
    loader: async () => {
        // Раздел «Банк заданий» виден только учителю: неавторизованного редиректим на логин,
        // ученика — на главную. ensureSession сверяет токены со storage и обновляет их при
        // необходимости — проверка не по устаревшей копии сессии в памяти.
        if (!(await AuthService.ensureSession())) {
            throw redirect({ to: '/auth/login' });
        }
        if (!AuthService.hasTeacherAccess()) {
            throw redirect({ to: '/' });
        }
    },
    component: () => <TasksBankView />,
});
