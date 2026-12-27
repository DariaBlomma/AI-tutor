import { api } from '@/core/api/AxiosInstance';
import type { LessonCatalogCourse, LessonMeta } from '@/lesson/types';

const CATALOG_PATH = '/catalog';
const TEACHER_LESSONS_PATH = '/teacher/lessons';

/** Пейлоад создания урока (зеркалит DTO бэкенда). */
export interface CreateLessonPayload {
    courseId: number;
    title: string;
    levels: string[];
    topicIds: number[];
    taskTypeIds: number[];
}

/** Каталог учебного контента: курсы → уроки. Учитель видит свои курсы,
 *  ученик — курсы своего учителя (путь /catalog/**, обе роли). */
export class LessonCatalogService {
    /** Дерево «курсы → уроки»: GET /api/catalog/courses. */
    static async getCatalog(): Promise<LessonCatalogCourse[]> {
        const response = await api.get<LessonCatalogCourse[]>(`${CATALOG_PATH}/courses`);
        return response.data;
    }

    /** Деталь урока по слагу: GET /api/catalog/lessons/{slug}. 404 — урока нет. */
    static async getLessonBySlug(slug: string): Promise<LessonMeta> {
        const response = await api.get<LessonMeta>(`${CATALOG_PATH}/lessons/${encodeURIComponent(slug)}`);
        return response.data;
    }

    /** Создание урока в курсе (только учитель): POST /api/teacher/lessons. */
    static async createLesson(payload: CreateLessonPayload): Promise<LessonMeta> {
        const response = await api.post<LessonMeta>(TEACHER_LESSONS_PATH, payload);
        return response.data;
    }
}
