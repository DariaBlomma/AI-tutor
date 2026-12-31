import { api } from '@/core/api/AxiosInstance';
import type {
    CreateVocabulariesPayload,
    VocabularyCreated,
    VocabularyListItem,
    VocabularyListQuery,
} from '@/dictionary/types';

const VOCABULARIES_PATH = '/vocabularies';

/** Словари: список учителя с фильтрами и создание словариков на странице урока. */
export class DictionaryService {
    /** GET /api/vocabularies?scope=&courseId=&studentId= — общие словари (любых авторов) + свои индивидуальные. */
    static async getVocabularies(query: VocabularyListQuery = {}): Promise<VocabularyListItem[]> {
        const response = await api.get<VocabularyListItem[]>(VOCABULARIES_PATH, { params: query });
        return response.data;
    }

    /** POST /api/vocabularies — одно сохранение создаёт до двух словарей (New words / Pronunciation). */
    static async createVocabularies(payload: CreateVocabulariesPayload): Promise<VocabularyCreated[]> {
        const response = await api.post<VocabularyCreated[]>(VOCABULARIES_PATH, payload);
        return response.data;
    }
}
