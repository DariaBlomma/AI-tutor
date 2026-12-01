import { api } from '@/core/api/AxiosInstance';
import type { ExamMechanicDropdownItem, ExamType } from '@/task/types';

// Базовый путь Drop-down контроллера экзамен-механик (context-path /api уже в baseURL).
const EXAM_MECHANICS_PATH = '/tasks/exam-mechanics';

// Справочник экзамен-механик для формы создания задания (только чтение).
export class ExamMechanicsService {
    /**
     * GET /tasks/exam-mechanics/active?examType=...&year=... -> List<ExamMechanicDropdownItem>.
     * Только ACTIVE-механики выбранного examType; год опционален (бэк берёт последний доступный).
     */
    static async getActive(examType: ExamType, year?: number): Promise<ExamMechanicDropdownItem[]> {
        const response = await api.get<ExamMechanicDropdownItem[]>(`${EXAM_MECHANICS_PATH}/active`, {
            params: { examType, year },
        });
        return response.data;
    }
}
