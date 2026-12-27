import { api } from '@/core/api/AxiosInstance';
import type {
    PageDto,
    TaskAssignmentDto,
    TaskCreateRequestDto,
    TaskResponseDto,
    TaskSummary,
    TaskUpdateRequestDto,
    TaskUsageDto,
    TasksQueryParams,
} from '@/task/types';

// Базовый путь контроллера заданий (TaskController, context-path /api уже в baseURL).
const TASKS_PATH = '/tasks';

// Банк заданий: список с фильтрами/пагинацией (только чтение) и создание.
export class TasksBankService {
    /**
     * GET /api/tasks -> Page<TaskSummaryResponse>.
     * Серверная пагинация: page/size; фильтры: search, taskTypeId, includeMixed.
     */
    static async getTasks(params?: TasksQueryParams): Promise<PageDto<TaskSummary>> {
        // courseIds — массив: сериализуем в повторяющиеся параметры (courseIds=1&courseIds=2),
        // так их ждёт Spring (@RequestParam List<Long>). Дефолтный сериализатор axios добавил бы [] в имя.
        const response = await api.get<PageDto<TaskSummary>>(TASKS_PATH, {
            params,
            paramsSerializer: { indexes: null },
        });
        return response.data;
    }

    /** POST /api/tasks -> TaskResponse. */
    static async createTask(payload: TaskCreateRequestDto): Promise<TaskResponseDto> {
        const response = await api.post<TaskResponseDto>(TASKS_PATH, payload);
        return response.data;
    }

    /** PUT /api/tasks/{id} -> TaskResponse — редактирование задания (бэк проверяет владение, 403 для чужих). */
    static async updateTask(id: number, payload: TaskUpdateRequestDto): Promise<TaskResponseDto> {
        const response = await api.put<TaskResponseDto>(`${TASKS_PATH}/${id}`, payload);
        return response.data;
    }

    /** DELETE /api/tasks/{id} -> 204. Бэк проверяет владение (403 для чужих заданий). */
    static async deleteTask(id: number): Promise<void> {
        await api.delete<void>(`${TASKS_PATH}/${id}`);
    }

    /**
     * PUT /api/tasks/{id}/courses — обновление только курсовой привязки задания.
     * Бэк синхронизирует: удаляет из курсов, которых нет в courseIds,
     * добавляет в новые.
     */
    static async updateTaskCourseIds(id: number, courseIds: number[]): Promise<void> {
        await api.put<void>(`${TASKS_PATH}/${id}/courses`, { courseIds });
    }

    /** GET /api/tasks/by-public-id/{publicId} -> TaskResponse — страница просмотра задания. */
    static async getTaskByPublicId(publicId: string): Promise<TaskResponseDto> {
        const response = await api.get<TaskResponseDto>(`${TASKS_PATH}/by-public-id/${encodeURIComponent(publicId)}`);
        return response.data;
    }

    /** GET /api/tasks/{id} -> TaskResponse — по числовому id (уроки ссылаются на задания по id окружения). */
    static async getTaskById(id: number): Promise<TaskResponseDto> {
        const response = await api.get<TaskResponseDto>(`${TASKS_PATH}/${id}`);
        return response.data;
    }

    /**
     * GET /api/tasks/by-public-id/{publicId}/usage -> TaskUsageResponse — назначено/решено ли задание.
     * Страница редактирования блокирует по нему пункты и текст материала (бэк проверяет это же при PUT — 400).
     */
    static async getTaskUsage(publicId: string): Promise<TaskUsageDto> {
        const response = await api.get<TaskUsageDto>(`${TASKS_PATH}/by-public-id/${encodeURIComponent(publicId)}/usage`);
        return response.data;
    }

    /**
     * GET /api/tasks/{id}/assignments -> список учеников с активными назначениями.
     * Только ACTIVE (ASSIGNED / IN_PROGRESS), без дубликатов и отменённых.
     */
    static async getTaskAssignments(taskId: number): Promise<TaskAssignmentDto[]> {
        const response = await api.get<TaskAssignmentDto[]>(`${TASKS_PATH}/${taskId}/assignments`);
        return response.data;
    }
}
