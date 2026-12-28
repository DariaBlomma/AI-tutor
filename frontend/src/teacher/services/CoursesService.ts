import { api } from '@/core/api/AxiosInstance';
import type {
    CourseByTask,
    CourseBulkAddRequestDto,
    CourseRequestDto,
    CourseResponseDto,
    CourseSummary,
    CourseTaskAddRequestDto,
} from '@/teacher/types';

// Базовый путь контроллера курсов (CourseController, context-path /api уже в baseURL).
const COURSES_PATH = '/courses';

// Курсы учителя: список с флагом «задание уже в курсе» (попап выбора курса на странице
// просмотра задания) и добавление/удаление задания из курса.
export class CoursesService {
    /** GET /api/courses -> List<CourseSummaryResponse> — список «Мои курсы» (фильтр банка заданий). */
    static async getCourses(): Promise<CourseSummary[]> {
        const response = await api.get<CourseSummary[]>(COURSES_PATH);
        return response.data;
    }

    /** POST /api/courses { name, studentIds? } -> CourseResponse — создание курса. */
    static async createCourse(payload: CourseRequestDto): Promise<CourseSummary> {
        const response = await api.post<CourseResponseDto>(COURSES_PATH, payload);
        // Ответ CourseResponse содержит те же id/name (+ состав tasks — он нам здесь не нужен).
        return { id: response.data.id, name: response.data.name, taskCount: 0, createdAt: response.data.createdAt ?? '', updatedAt: response.data.updatedAt ?? '' };
    }

    /** GET /api/courses/{courseId} -> CourseResponse — детали курса (studentIds для формы редактирования). */
    static async getCourse(courseId: number): Promise<CourseResponseDto> {
        const response = await api.get<CourseResponseDto>(`${COURSES_PATH}/${courseId}`);
        return response.data;
    }

    /** PUT /api/courses/{courseId} { name, studentIds? } -> CourseResponse — обновление курса. */
    static async updateCourse(courseId: number, payload: CourseRequestDto): Promise<void> {
        await api.put(`${COURSES_PATH}/${courseId}`, payload);
    }

    /** DELETE /api/courses/{courseId} — soft-delete, состав заданий в банке не трогается. */
    static async deleteCourse(courseId: number): Promise<void> {
        await api.delete(`${COURSES_PATH}/${courseId}`);
    }

    /** GET /api/courses?taskId={taskId} -> List<CourseByTaskResponse>. */
    static async getCoursesWithTaskFlag(taskId: number): Promise<CourseByTask[]> {
        const response = await api.get<CourseByTask[]>(COURSES_PATH, { params: { taskId } });
        return response.data;
    }

    /** POST /api/courses/{courseId}/tasks -> CourseResponse (position=null — в конец). */
    static async addTaskToCourse(courseId: number, payload: CourseTaskAddRequestDto): Promise<void> {
        await api.post(`${COURSES_PATH}/${courseId}/tasks`, payload);
    }

    /** DELETE /api/courses/{courseId}/tasks/{taskId} -> CourseResponse (задание остаётся в банке). */
    static async removeTaskFromCourse(courseId: number, taskId: number): Promise<void> {
        await api.delete(`${COURSES_PATH}/${courseId}/tasks/${taskId}`);
    }

    /** Bulk-добавление заданий в курсы — один запрос вместо N×M. */
    static async bulkAddTasks(payload: CourseBulkAddRequestDto): Promise<void> {
        await api.post(`${COURSES_PATH}/bulk-add`, payload);
    }
}
