import { api } from '@/core/api/AxiosInstance';
import type { TheoryBlockDto, TheoryBlockPayload } from '@/lesson/types';

// Библиотека блоков теории учителя (/theory — TEACHER-only в SecurityConfig).
const THEORY_PATH = '/theory';

export class TheoryService {
    /** Список блоков теории учителя: GET /api/theory. */
    static async list(): Promise<TheoryBlockDto[]> {
        const response = await api.get<TheoryBlockDto[]>(THEORY_PATH);
        return response.data;
    }

    /** Создание блока: POST /api/theory. */
    static async create(payload: TheoryBlockPayload): Promise<TheoryBlockDto> {
        const response = await api.post<TheoryBlockDto>(THEORY_PATH, payload);
        return response.data;
    }

    /** Обновление блока: PUT /api/theory/{id}. */
    static async update(id: number, payload: TheoryBlockPayload): Promise<TheoryBlockDto> {
        const response = await api.put<TheoryBlockDto>(`${THEORY_PATH}/${id}`, payload);
        return response.data;
    }

    /** Мягкое удаление блока: DELETE /api/theory/{id}. */
    static async delete(id: number): Promise<void> {
        await api.delete<void>(`${THEORY_PATH}/${id}`);
    }
}
