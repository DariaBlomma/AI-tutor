import { createFileRoute } from '@tanstack/react-router';
import { ReportDetailView } from '@/reports/ui/views/ReportDetailView/ReportDetailView';
import { ReportsStudentService } from '@/reports/services/ReportsStudentService';
import { AuthService } from '@/auth/services/AuthService';
import { parseLessonFromSearch } from '@/lesson/utils';

// ?from=<lessonId> — возврат «к уроку»: пришёл с карточки урока → вместо
// «К домашним заданиям» показываем «Вернуться к уроку».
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
    validateSearch: (search: Record<string, unknown>) => ({
        from: parseLessonFromSearch(search.from),
    }),
    component: StudentWorkReportRoute,
});

function StudentWorkReportRoute() {
    const { workId } = Route.useLoaderData();
    const { from } = Route.useSearch();
    return (
        <ReportDetailView
            workId={workId}
            fetcher={() => ReportsStudentService.getWorkReportDetail(workId)}
            backLinkProps={from
                ? { to: `/lessons/${from}`, label: 'Вернуться к уроку' }
                : { to: '/reports', label: 'К домашним заданиям' }}
            showStudentName={false}
        />
    );
}
