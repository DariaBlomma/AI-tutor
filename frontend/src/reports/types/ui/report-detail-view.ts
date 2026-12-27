import type { WorkReportDetailDto } from '@/reports/types/models';

/** Пропсы страницы-отчёта по работе (общие учителю и ученику; fetcher задаёт эндпоинт роли). */
export interface ReportDetailViewProps {
    workId: number;
    fetcher: () => Promise<WorkReportDetailDto>;
    /** Ссылка возврата; по умолчанию — «К отчетам» на /reports без query-параметров. */
    backLinkProps?: { to: string; label: string; search?: Record<string, unknown> };
    showStudentName?: boolean;
}
