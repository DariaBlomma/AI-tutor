import { api } from '@/core/api/AxiosInstance';
import type {
    CompletedExamReportsResponse,
    CompletedReportsQuery,
    CompletedReportsResponse,
    ReportsAssignmentFilters,
    ReportsAssignmentPage,
    WorkReportDetailDto,
} from '@/reports/types';
import { buildCompletedReportsQueryParams, buildReportsWorkQueryParams } from '@/reports/utils';

const REPORTS_PATH = '/teacher';

// Отчёты учителя: детальный отчёт по работе, список назначений и сводка по выполненным заданиям ученика.
export class ReportsTeacherService {
    /** GET /api/teacher/students/{studentId}/work/{workId}/report — детали выполненной работы. */
    static async getWorkReportDetail(
        studentId: number,
        workId: number,
    ): Promise<WorkReportDetailDto> {
        const response = await api.get<WorkReportDetailDto>(
            `${REPORTS_PATH}/students/${studentId}/work/${workId}/report`,
        );
        return response.data;
    }

    /** GET /api/teacher/reports/{studentId}/works — страница назначений ученика. */
    static async getStudentWorks(
        studentId: number,
        filters?: ReportsAssignmentFilters,
    ): Promise<ReportsAssignmentPage> {
        const response = await api.get<ReportsAssignmentPage>(
            `${REPORTS_PATH}/reports/${studentId}/works`,
            { params: buildReportsWorkQueryParams(filters) },
        );
        return response.data;
    }

    /** GET /api/teacher/reports/{studentId}/completed — сводка по выполненным заданиям ученика (обычные задания). */
    static async getCompletedReports(
        studentId: number,
        query: CompletedReportsQuery,
    ): Promise<CompletedReportsResponse> {
        const response = await api.get<CompletedReportsResponse>(
            `${REPORTS_PATH}/reports/${studentId}/completed`,
            { params: buildCompletedReportsQueryParams(query) },
        );
        return response.data;
    }

    /** GET /api/teacher/reports/{studentId}/completed/exam — сводка по экзаменационным заданиям ученика (вкладка «Экзамен»). */
    static async getExamCompletedReports(
        studentId: number,
        query: CompletedReportsQuery,
    ): Promise<CompletedExamReportsResponse> {
        const response = await api.get<CompletedExamReportsResponse>(
            `${REPORTS_PATH}/reports/${studentId}/completed/exam`,
            { params: buildCompletedReportsQueryParams(query) },
        );
        return response.data;
    }
}
