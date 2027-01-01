import { createFileRoute, redirect } from '@tanstack/react-router';
import { RefsManageView } from '@/task/ui/views/TaskRefsManageView/RefsManageView';
import { AuthService } from '@/auth/services/AuthService.ts';

export const Route = createFileRoute('/tasks-bank/topics')({
    loader: () => {
        // Управление лексическими темами — только админ (как грам. типы).
        if (!AuthService.hasAdminAccess()) {
            throw redirect({ to: '/tasks-bank' });
        }
    },
    component: () => <RefsManageView kind="topics"/>,
});
