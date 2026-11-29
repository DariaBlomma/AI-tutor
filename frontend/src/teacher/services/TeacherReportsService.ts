import { api } from '@/core/api/AxiosInstance';
import type { ReportsAssignmentFilters, ReportsAssignmentPage } from '@/reports/types';
import { buildReportsWorkQueryParams } from '@/reports/utils';

const TEACHER_PATH = '/teacher';

// Отчёты учителя по назначениям ученика (вкладка «Отчёты»).
export class TeacherReportsService {
    /** GET /api/teacher/reports/{studentId}/works -> страница назначений ученика. */
    static async getStudentWorks(
        studentId: number,
        filters?: ReportsAssignmentFilters,
    ): Promise<ReportsAssignmentPage> {
        const response = await api.get<ReportsAssignmentPage>(
            `${TEACHER_PATH}/reports/${studentId}/works`,
            { params: buildReportsWorkQueryParams(filters) },
        );
        return response.data;
    }
}
