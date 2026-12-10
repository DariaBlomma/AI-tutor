import { api } from '@/core/api/AxiosInstance';
import type {
    CompletedExamReportsResponse,
    CompletedReportsQuery,
    CompletedReportsResponse,
    WorkReportDetailDto,
} from '@/reports/types';
import { buildCompletedReportsQueryParams } from '@/reports/utils';

const STUDENT_PATH = '/student';

export class ReportsStudentService {
    /** GET /api/student/work/{workId}/report — детали выполненной работы. */
    static async getWorkReportDetail(workId: number): Promise<WorkReportDetailDto> {
        const response = await api.get<WorkReportDetailDto>(
            `${STUDENT_PATH}/work/${workId}/report`,
        );
        return response.data;
    }

    /** GET /api/student/reports/completed — сводка по выполненным заданиям ученика (обычные задания). */
    static async getCompletedReports(query: CompletedReportsQuery): Promise<CompletedReportsResponse> {
        const response = await api.get<CompletedReportsResponse>(
            `${STUDENT_PATH}/reports/completed`,
            { params: buildCompletedReportsQueryParams(query) },
        );
        return response.data;
    }

    /** GET /api/student/reports/completed/exam — сводка по экзаменационным заданиям ученика (вкладка «Экзамен»). */
    static async getExamCompletedReports(
        query: CompletedReportsQuery,
    ): Promise<CompletedExamReportsResponse> {
        const response = await api.get<CompletedExamReportsResponse>(
            `${STUDENT_PATH}/reports/completed/exam`,
            { params: buildCompletedReportsQueryParams(query) },
        );
        return response.data;
    }
}
