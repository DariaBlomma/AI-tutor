import { api } from '@/core/api/AxiosInstance';
import type { LessonMeta } from '@/lesson/types';

// Уроки каталога: чтение по слагу (/catalog — обе роли) и создание в курсе (только учитель).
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

export class LessonService {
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
