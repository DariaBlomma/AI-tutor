import { api } from '@/core/api/AxiosInstance';
import { buildRecordingFormData } from '@/student/utils';
import type { RecorderOutput } from '@/shared/types';
import type {
    StudentWorkDetailResponse,
    StudentSubmitAnswerRequest,
    StudentSubmitAnswerResponse,
    StudentSubmitMatchingRequest,
    StudentSubmitMatchingResponse,
    StudentWorkSummaryResponse,
} from '@/student/types';

const STUDENT_PATH = '/student';

/**
 * Сервис для выполнения работ студентом.
 * Использует endpoint'ы бэкенда:
 * - GET /api/student/work/{workId} — детальная информация
 * - POST /api/student/work/{workId}/start — старт работы
 * - POST /api/student/work/{workId}/items/{itemId}/submit — проверка ответа
 * - POST /api/student/work/{workId}/submit-for-review — сдача устной работы на проверку (с записью или без)
 * - POST /api/student/work/{workId}/complete — завершение работы
 * - GET /api/student/work/{workId}/summary — результаты
 */
export class StudentWorkService {
    /** GET /api/student/work/{workId} — детальная информация о работе. */
    static async getWorkDetail(workId: number): Promise<StudentWorkDetailResponse> {
        const response = await api.get<StudentWorkDetailResponse>(`${STUDENT_PATH}/work/${workId}`);
        return response.data;
    }

    /** POST /api/student/work/{workId}/start — старт работы (ASSIGNED → IN_PROGRESS). */
    static async startWork(workId: number): Promise<StudentWorkDetailResponse> {
        const response = await api.post<StudentWorkDetailResponse>(`${STUDENT_PATH}/work/${workId}/start`);
        return response.data;
    }

    /** POST /api/student/work/{workId}/items/{itemId}/submit — проверка ответа. */
    static async submitAnswer(
        workId: number,
        itemId: number,
        data: StudentSubmitAnswerRequest,
    ): Promise<StudentSubmitAnswerResponse> {
        const response = await api.post<StudentSubmitAnswerResponse>(
            `${STUDENT_PATH}/work/${workId}/items/${itemId}/submit`,
            data,
        );
        return response.data;
    }

    /** POST /api/student/work/{workId}/matching/submit — проверка ответа по всему matching-заданию одной строкой. */
    static async submitMatching(
        workId: number,
        data: StudentSubmitMatchingRequest,
    ): Promise<StudentSubmitMatchingResponse> {
        const response = await api.post<StudentSubmitMatchingResponse>(
            `${STUDENT_PATH}/work/${workId}/matching/submit`,
            data,
        );
        return response.data;
    }

    /** POST /api/student/work/{workId}/complete — завершение работы (IN_PROGRESS → COMPLETED). */
    static async completeWork(workId: number): Promise<StudentWorkDetailResponse> {
        const response = await api.post<StudentWorkDetailResponse>(`${STUDENT_PATH}/work/${workId}/complete`);
        return response.data;
    }

    /**
     * POST /api/student/work/{workId}/submit-for-review — сдать устную работу на проверку (→ PENDING_REVIEW).
     * С записью ответа — multipart (file, durationSeconds), без записи — пустой запрос.
     */
    static async submitForReview(
        workId: number,
        recording?: RecorderOutput | null,
    ): Promise<StudentWorkDetailResponse> {
        // У экземпляра дефолтный Content-Type — application/json: с ним axios превращает FormData в JSON.
        // С multipart/form-data браузер сам подставит границу (boundary).
        const response = await api.post<StudentWorkDetailResponse>(
            `${STUDENT_PATH}/work/${workId}/submit-for-review`,
            recording ? buildRecordingFormData(recording) : undefined,
            recording ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined,
        );
        return response.data;
    }

    /** GET /api/student/work/{workId}/summary — результаты работы. */
    static async getWorkSummary(workId: number): Promise<StudentWorkSummaryResponse> {
        const response = await api.get<StudentWorkSummaryResponse>(`${STUDENT_PATH}/work/${workId}/summary`);
        return response.data;
    }
}
