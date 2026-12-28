import { createFileRoute } from '@tanstack/react-router';
import { ReportDetailView } from '@/reports/ui/views/ReportDetailView/ReportDetailView';
import { ReportsTeacherService } from '@/reports/services/ReportsTeacherService';
import { AuthService } from '@/auth/services/AuthService';

export const Route = createFileRoute('/teacher/students/$studentId/work/$workId/report')({
    loader: async ({ params }) => {
        if (!AuthService.hasTeacherAccess()) {
            throw new Error('Доступ запрещён');
        }
        const studentId = Number(params.studentId);
        const workId = Number(params.workId);
        if (isNaN(studentId) || isNaN(workId)) {
            throw new Error('Некорректный ID');
        }
        return { studentId, workId };
    },
    component: TeacherStudentWorkReportRoute,
});

function TeacherStudentWorkReportRoute() {
    const { studentId, workId } = Route.useLoaderData();
    return (
        <ReportDetailView
            workId={workId}
            fetcher={() => ReportsTeacherService.getWorkReportDetail(studentId, workId)}
            // ?student= возвращает учителя на «Отчеты» раздела «Ученики» с тем же выбранным учеником.
            backLinkProps={{ to: '/teacher/students/reports', label: 'К отчетам', search: { student: studentId } }}
            showStudentName={false}
        />
    );
}
