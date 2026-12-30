import { api } from '@/core/api/AxiosInstance';
import type { LessonDetail, LessonMeta, LessonStyle } from '@/lesson/types';

// Уроки каталога: чтение по слагу (/catalog — обе роли) и запись в курсе (только учитель).
const CATALOG_PATH = '/catalog';
const TEACHER_LESSONS_PATH = '/teacher/lessons';

/** Пейлоад создания урока (зеркалит LessonRequest бэкенда). */
export interface CreateLessonPayload {
    courseId: number;
    title: string;
    levels: string[];
    topicIds: number[];
    taskTypeIds: number[];
    /** Стиль оформления (необязательно; по умолчанию CASUAL). */
    style?: LessonStyle;
    /** Контент секций — JSON-строка документа (необязательно; урок можно собрать позже). */
    content?: string;
}

/** Пейлоад обновления урока (зеркалит LessonUpdateRequest; слаг и курс не меняются). */
export interface UpdateLessonPayload {
    title: string;
    levels: string[];
    topicIds: number[];
    taskTypeIds: number[];
    style?: LessonStyle;
    content?: string;
}

export class LessonService {
    /** Деталь урока по слагу: GET /api/catalog/lessons/{slug}. 404 — урока нет. */
    static async getLessonBySlug(slug: string): Promise<LessonDetail> {
        const response = await api.get<LessonDetail>(`${CATALOG_PATH}/lessons/${encodeURIComponent(slug)}`);
        return response.data;
    }

    /** Создание урока в курсе (только учитель): POST /api/teacher/lessons. */
    static async createLesson(payload: CreateLessonPayload): Promise<LessonMeta> {
        const response = await api.post<LessonMeta>(TEACHER_LESSONS_PATH, payload);
        return response.data;
    }

    /** Обновление мета + контента урока (только учитель): PUT /api/teacher/lessons/{id}. */
    static async updateLesson(id: number, payload: UpdateLessonPayload): Promise<LessonMeta> {
        const response = await api.put<LessonMeta>(`${TEACHER_LESSONS_PATH}/${id}`, payload);
        return response.data;
    }

    /** Мягкое удаление урока (только учитель): DELETE /api/teacher/lessons/{id}. */
    static async deleteLesson(id: number): Promise<void> {
        await api.delete<void>(`${TEACHER_LESSONS_PATH}/${id}`);
    }
}
