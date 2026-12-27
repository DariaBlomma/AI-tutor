import { api } from '@/core/api/AxiosInstance';
import type { CreateVocabulariesPayload, VocabularyCreated } from '@/lesson/types';

const VOCABULARIES_PATH = '/vocabularies';

/** Словарики (прототип): создание учителем на странице урока. Просмотр — на следующем этапе. */
export class VocabularyService {
    /** POST /api/vocabularies — одно сохранение создаёт до двух словарей (New words / Pronunciation). */
    static async createVocabularies(payload: CreateVocabulariesPayload): Promise<VocabularyCreated[]> {
        const response = await api.post<VocabularyCreated[]>(VOCABULARIES_PATH, payload);
        return response.data;
    }
}
