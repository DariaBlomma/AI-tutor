import { api } from '@/core/api/AxiosInstance';
import type { ReportsAssignmentFilters, ReportsAssignmentPage } from '@/reports/types';
import { buildReportsWorkQueryParams } from '@/reports/utils';

const STUDENT_PATH = '/student';

/**
 * Сервис для дашборда ученика.
 * Использует существующие endpoint'ы бэкенда:
 * - GET /api/student/work — список заданий ученика (с фильтрацией)
 * - GET /api/student/me/progress — прогресс по активным заданиям
 */
export class StudentDashboardService {
    /** GET /api/student/work — задания ученика с пагинацией и фильтрацией. */
    static async getWorks(filters?: ReportsAssignmentFilters): Promise<ReportsAssignmentPage> {
        const response = await api.get<ReportsAssignmentPage>(`${STUDENT_PATH}/work`, {
            params: buildReportsWorkQueryParams(filters),
        });
        return response.data;
    }

    /** GET /api/student/me/progress — прогресс по активным заданиям. */
    static async getProgress() {
        const response = await api.get(`${STUDENT_PATH}/me/progress`);
        return response.data;
    }
}
