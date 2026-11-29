import { createFileRoute } from '@tanstack/react-router';
import { ReportsTaskView } from '@/reports/ui/views/ReportsTaskView/ReportsTaskView';

export const Route = createFileRoute('/reports/tasks')({
    component: ReportsTaskView,
});
