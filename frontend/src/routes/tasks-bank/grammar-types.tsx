import { createFileRoute, redirect } from '@tanstack/react-router';
import { RefsManageView } from '@/task/ui/views/TaskRefsManageView/RefsManageView';
import { AuthService } from '@/auth/services/AuthService.ts';

export const Route = createFileRoute('/tasks-bank/grammar-types')({
    loader: () => {
        // Справочник грам-типов: создание/правка — только админ (бэк закрывает запись).
        if (!AuthService.hasAdminAccess()) {
            throw redirect({ to: '/tasks-bank' });
        }
    },
    component: () => <RefsManageView kind="grammar-types"/>,
});
