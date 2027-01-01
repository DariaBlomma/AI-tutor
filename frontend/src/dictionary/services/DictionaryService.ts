import { api } from '@/core/api/AxiosInstance';
import { buildRecordingFormData } from '@/student/utils';
import type { RecorderOutput } from '@/shared/types';
import type {
    StudentVocabularyListItem,
    StudentVocabularyListQuery,
    VocabularyAnswerPayload,
    VocabularyAnswerResponse,
    VocabularyAttemptReport,
    VocabularyAttemptSession,
    VocabularyDetail,
    VocabularyListItem,
    VocabularyListQuery,
    VocabularyReviewAttempt,
    VocabularyReviewMarkPayload,
    VocabularyReviewMarkResponse,
    VocabularySavePayload,
    VocabularyStatistics,
    VocabularyStatisticsQuery,
} from '@/dictionary/types';

const VOCABULARIES_PATH = '/vocabularies';
const STUDENT_VOCABULARIES_PATH = '/student/vocabularies';
const STUDENT_ATTEMPTS_PATH = `${STUDENT_VOCABULARIES_PATH}/attempts`;

/** Словари: списки учителя и ученика, словарь целиком, создание и обновление; прохождение словаря учеником и отчёт по попытке. */
export class DictionaryService {
    /** GET /api/vocabularies?scope=&courseId=&studentId= — общие словари (любых авторов) + свои индивидуальные. */
    static async getVocabularies(query: VocabularyListQuery = {}): Promise<VocabularyListItem[]> {
        const response = await api.get<VocabularyListItem[]>(VOCABULARIES_PATH, { params: query });
        return response.data;
    }

    /** GET /api/student/vocabularies?courseId= — словари, назначенные ученику: streak, наступившие слова, незаконченная попытка. */
    static async getStudentVocabularies(query: StudentVocabularyListQuery = {}): Promise<StudentVocabularyListItem[]> {
        const response = await api.get<StudentVocabularyListItem[]>(STUDENT_VOCABULARIES_PATH, { params: query });
        return response.data;
    }

    /** GET /api/vocabularies/{id} — словарь целиком для формы редактирования. */
    static async getVocabulary(id: number): Promise<VocabularyDetail> {
        const response = await api.get<VocabularyDetail>(`${VOCABULARIES_PATH}/${id}`);
        return response.data;
    }

    /** GET /api/vocabularies/{id}/statistics — история и статистика словаря по ученикам. */
    static async getVocabularyStatistics(id: number, query: VocabularyStatisticsQuery = {}): Promise<VocabularyStatistics> {
        const response = await api.get<VocabularyStatistics>(`${VOCABULARIES_PATH}/${id}/statistics`, { params: query });
        return response.data;
    }

    /** GET /api/vocabularies/{id}/review?studentId= — старейшая попытка ученика на проверке («Произношение»); когда проверять нечего — ошибка бэка. */
    static async getReviewAttempt(vocabularyId: number, studentId: number): Promise<VocabularyReviewAttempt> {
        const response = await api.get<VocabularyReviewAttempt>(`${VOCABULARIES_PATH}/${vocabularyId}/review`,
            { params: { studentId } });
        return response.data;
    }

    /** POST /api/vocabularies/attempts/{attemptId}/review — отметка слова верно/неверно; последний отмеченный слов завершает проверку. */
    static async markReviewAnswer(attemptId: number, payload: VocabularyReviewMarkPayload): Promise<VocabularyReviewMarkResponse> {
        const response = await api.post<VocabularyReviewMarkResponse>(`${VOCABULARIES_PATH}/attempts/${attemptId}/review`, payload);
        return response.data;
    }

    /** POST /api/vocabularies — создание: полная форма или один блок короткой формы урока. */
    static async createVocabulary(payload: VocabularySavePayload): Promise<VocabularyDetail> {
        const response = await api.post<VocabularyDetail>(VOCABULARIES_PATH, payload);
        return response.data;
    }

    /** PUT /api/vocabularies/{id} — обновление: все поля заменяются телом. */
    static async updateVocabulary(id: number, payload: VocabularySavePayload): Promise<VocabularyDetail> {
        const response = await api.put<VocabularyDetail>(`${VOCABULARIES_PATH}/${id}`, payload);
        return response.data;
    }

    /** DELETE /api/vocabularies/{id} — физическое удаление: прогресс, попытки и статистика учеников удаляются каскадом. */
    static async deleteVocabulary(id: number): Promise<void> {
        await api.delete(`${VOCABULARIES_PATH}/${id}`);
    }

    /** DELETE /api/vocabularies/by-student/{studentId} — все индивидуальные словари ученика (учитель — свои). */
    static async deleteDictionariesByStudent(studentId: number): Promise<void> {
        await api.delete(`${VOCABULARIES_PATH}/by-student/${studentId}`);
    }

    /** DELETE /api/vocabularies/by-course/{courseId} — все словари курса (админ). */
    static async deleteDictionariesByCourse(courseId: number): Promise<void> {
        await api.delete(`${VOCABULARIES_PATH}/by-course/${courseId}`);
    }

    /** POST /api/student/vocabularies/{id}/attempts — старт или продолжение попытки (10 слов с наступившим сроком). */
    static async startAttempt(vocabularyId: number): Promise<VocabularyAttemptSession> {
        const response = await api.post<VocabularyAttemptSession>(`${STUDENT_VOCABULARIES_PATH}/${vocabularyId}/attempts`);
        return response.data;
    }

    /** POST /api/student/vocabularies/attempts/{id}/answers — печатный ответ; последний ответ завершает попытку. */
    static async submitAttemptAnswer(attemptId: number, payload: VocabularyAnswerPayload): Promise<VocabularyAnswerResponse> {
        const response = await api.post<VocabularyAnswerResponse>(`${STUDENT_ATTEMPTS_PATH}/${attemptId}/answers`, payload);
        return response.data;
    }

    /** POST /api/student/vocabularies/attempts/{id}/answers/{wordId}/recording — запись слова («Произношение»): multipart. */
    static async uploadAttemptRecording(
        attemptId: number,
        wordId: number,
        recording: RecorderOutput,
    ): Promise<VocabularyAnswerResponse> {
        const response = await api.post<VocabularyAnswerResponse>(
            `${STUDENT_ATTEMPTS_PATH}/${attemptId}/answers/${wordId}/recording`,
            buildRecordingFormData(recording),
            { headers: { 'Content-Type': 'multipart/form-data' } },
        );
        return response.data;
    }

    /** GET /api/student/vocabularies/attempts/{id} — детальный отчёт по попытке. */
    static async getAttemptReport(attemptId: number): Promise<VocabularyAttemptReport> {
        const response = await api.get<VocabularyAttemptReport>(`${STUDENT_ATTEMPTS_PATH}/${attemptId}`);
        return response.data;
    }
}
