import { ExecutionVariant } from '@/task/types';

// Краткая информация о привязанном учителе — вложенный DTO ответа
// GET /api/user/me (com.aitutor.backend.dto.user.UserResponse.TeacherBriefDto).
export interface TeacherBrief {
    id: number;
    userName: string;
    firstName: string | null;
    lastName: string | null;
    // Отображаемое имя: "Иван Петров" либо username, если имя не указано.
    fullName: string;
    // Код учителя (T-XXXXXX) — тот же, по которому ученик привязывается при регистрации.
    teacherCode: string;
}

// Контракты бэкенда для страницы просмотра задания (курсы, назначение ученикам):
// com.aitutor.backend.dto.course / dto.student.

// GET /api/courses?taskId= -> CourseByTaskResponse — курс в попапе выбора курса.
export interface CourseByTask {
    id: number;
    name: string;
    /** Задание уже в курсе: в попапе этот курс предлагается убрать, а не добавить. */
    hasTask: boolean;
}

// POST /api/courses/{id}/tasks -> CourseTaskAddRequest (position=null — в конец курса).
export interface CourseTaskAddRequestDto {
    taskId: number;
    position?: number | null;
}

// GET /api/courses (без taskId) -> CourseSummaryResponse — строка списка «Мои курсы»
// (фильтр по курсам на странице банка заданий).
export interface CourseSummary {
    id: number;
    name: string;
    taskCount: number;
    createdAt: string;
    updatedAt: string;
}

// POST /api/courses, PUT /api/courses/{id} -> CourseRequest. studentIds — привязка
// учеников к курсу (users с ролью STUDENT, ученики этого учителя); отсутствует — без привязки.
export interface CourseRequestDto {
    name: string;
    studentIds?: number[];
}

// GET/POST/PUT /api/courses/{id} -> CourseResponse. Состав tasks (задания в порядке курса)
// здесь не нужен — зеркалим только мета-поля и привязку учеников.
export interface CourseResponseDto {
    id: number;
    name: string;
    studentIds: number[];
    createdAt: string;
    updatedAt: string;
}

// POST /api/courses/bulk-add — bulk-добавление заданий в курсы.
export interface CourseBulkAddRequestDto {
    taskIds: number[];
    courseIds: number[];
}

// POST /api/teacher/assignments -> AssignTasksRequest. deadline — ISO-8601 UTC или null.
// executionVariant — вариант выполнения (тренировка/контрольная); отсутствует -> TRAINING на бэке.
export interface AssignTasksRequestDto {
    studentIds: number[];
    taskIds: number[];
    deadline?: string | null;
    executionVariant?: ExecutionVariant;
}

// POST /api/teacher/assignments -> AssignmentResultResponse.
// Дубли активных назначений бэк молча пропускает — об этом говорит skippedDuplicateCount.
export interface AssignmentResult {
    createdCount: number;
    skippedDuplicateCount: number;
}
