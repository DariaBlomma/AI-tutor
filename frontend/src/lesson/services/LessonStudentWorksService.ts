import { api } from '@/core/api/AxiosInstance';
import type { ReportsAssignmentPage } from '@/reports/types';

const STUDENT_WORKS_PATH = '/student/work';

/** Работы ученика по заданиям урока: GET /api/student/work?taskIds=…&size=100
 *  (свой билдер параметров — reports/utils не трогаем). Сериализатор повторяет
 *  параметры списка: taskIds=2&taskIds=4 — так их ждёт Spring @RequestParam List<Long>. */
export class LessonStudentWorksService {
    static async getWorksByTaskIds(taskIds: number[]): Promise<ReportsAssignmentPage> {
        const response = await api.get<ReportsAssignmentPage>(STUDENT_WORKS_PATH, {
            params: { page: 0, size: 100, taskIds },
            paramsSerializer: { indexes: null },
        });
        return response.data;
    }
}
