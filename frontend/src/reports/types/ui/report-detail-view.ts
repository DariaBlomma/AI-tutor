import type { WorkReportDetailDto } from '@/reports/types/models';

/** Пропсы страницы-отчёта по работе (общие учителю и ученику; fetcher задаёт эндпоинт роли). */
export interface ReportDetailViewProps {
    workId: number;
    fetcher: () => Promise<WorkReportDetailDto>;
    backLinkProps?: { to: string; label: string };
    showStudentName?: boolean;
}
