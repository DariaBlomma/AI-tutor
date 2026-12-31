import { api } from '@/core/api/AxiosInstance';
import type {
    StudentVocabularyListItem,
    StudentVocabularyListQuery,
    VocabularyDetail,
    VocabularyListItem,
    VocabularyListQuery,
    VocabularySavePayload,
} from '@/dictionary/types';

const VOCABULARIES_PATH = '/vocabularies';
const STUDENT_VOCABULARIES_PATH = '/student/vocabularies';

/** Словари: список учителя с фильтрами, список ученика, словарь целиком, создание и обновление. */
export class DictionaryService {
    /** GET /api/vocabularies?scope=&courseId=&studentId= — общие словари (любых авторов) + свои индивидуальные. */
    static async getVocabularies(query: VocabularyListQuery = {}): Promise<VocabularyListItem[]> {
        const response = await api.get<VocabularyListItem[]>(VOCABULARIES_PATH, { params: query });
        return response.data;
    }

    /** GET /api/student/vocabularies?courseId= — словари, назначенные ученику, со streak. */
    static async getStudentVocabularies(query: StudentVocabularyListQuery = {}): Promise<StudentVocabularyListItem[]> {
        const response = await api.get<StudentVocabularyListItem[]>(STUDENT_VOCABULARIES_PATH, { params: query });
        return response.data;
    }

    /** GET /api/vocabularies/{id} — словарь целиком для формы редактирования. */
    static async getVocabulary(id: number): Promise<VocabularyDetail> {
        const response = await api.get<VocabularyDetail>(`${VOCABULARIES_PATH}/${id}`);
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
}
