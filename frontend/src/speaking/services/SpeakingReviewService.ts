import { api } from '@/core/api/AxiosInstance';
import type {
    AudioTranscriptionDto,
    SpeakingReviewFormDto,
    SpeakingReviewSaveRequest,
    WorkReviewDto,
} from '@/speaking/types';

const TEACHER_WORKS_PATH = '/teacher/works';

// Проверка устных работ учителем (Этап 1 устной части ЕГЭ): расшифровка, баллы, ошибки, комментарий.
// Сохранение переводит работу из «На проверке» (PENDING_REVIEW) в «Выполнено» (COMPLETED).
export class SpeakingReviewService {
    /** GET /api/teacher/works/{workId}/speaking-review — форма проверки (задание + сохранённая проверка). */
    static async getReviewForm(workId: number): Promise<SpeakingReviewFormDto> {
        const response = await api.get<SpeakingReviewFormDto>(
            `${TEACHER_WORKS_PATH}/${workId}/speaking-review`,
        );
        return response.data;
    }

    /** PUT /api/teacher/works/{workId}/speaking-review — сохранить проверку (апсерт). */
    static async saveReview(workId: number, payload: SpeakingReviewSaveRequest): Promise<WorkReviewDto> {
        const response = await api.put<WorkReviewDto>(
            `${TEACHER_WORKS_PATH}/${workId}/speaking-review`,
            payload,
        );
        return response.data;
    }

    /** POST /api/teacher/works/{workId}/transcription/retry — повторить расшифровку записи после сбоя. */
    static async retryTranscription(workId: number): Promise<AudioTranscriptionDto> {
        const response = await api.post<AudioTranscriptionDto>(
            `${TEACHER_WORKS_PATH}/${workId}/transcription/retry`,
        );
        return response.data;
    }
}
