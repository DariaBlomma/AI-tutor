import { createFileRoute } from '@tanstack/react-router';
import { ReportDetailView } from '@/reports/ui/views/ReportDetailView/ReportDetailView';
import { ReportsStudentService } from '@/reports/services/ReportsStudentService';
import { AuthService } from '@/auth/services/AuthService';

export const Route = createFileRoute('/student/work/$workId/report')({
    loader: async ({ params }) => {
        const role = AuthService.getUserRole();
        if (role !== 'STUDENT') {
            throw new Error('Доступ запрещён');
        }
        const workId = Number(params.workId);
        if (isNaN(workId)) {
            throw new Error('Некорректный ID работы');
        }
        return { workId };
    },
    component: StudentWorkReportRoute,
});

function StudentWorkReportRoute() {
    const { workId } = Route.useLoaderData();
    return (
        <ReportDetailView
            workId={workId}
            fetcher={() => ReportsStudentService.getWorkReportDetail(workId)}
            backLinkProps={{ to: '/reports', label: 'К домашним заданиям' }}
            showStudentName={false}
        />
    );
}
