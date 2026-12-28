import { api } from '@/core/api/AxiosInstance';
import type { CourseCatalogCourse } from '@/course/types';

// Чтение каталога курсов (/catalog — обе роли; бэк сам фильтрует: учитель — свои курсы,
// ученик — только привязанные). Уроки внутри курса — тип LessonMeta модуля lesson.
const CATALOG_PATH = '/catalog';

export class CourseCatalogService {
    /** Дерево «курсы → уроки»: GET /api/catalog/courses. */
    static async getCatalog(): Promise<CourseCatalogCourse[]> {
        const response = await api.get<CourseCatalogCourse[]>(`${CATALOG_PATH}/courses`);
        return response.data;
    }
}
