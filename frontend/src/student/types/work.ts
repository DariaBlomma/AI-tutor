import type { TaskAssignmentStatus, TaskMechanics } from '@/task/types';

/** Зеркалит com.aitutor.backend.enums.TaskMechanics (на уровне Task). */
export type WorkMechanics = TaskMechanics;

/** Зеркалит com.aitutor.backend.enums.ItemProgressStatus. */
export type ItemProgressStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'SOLVED' | 'FAILED';

/** Ответ GET /student/work — карточка работы для списка.
 * Зеркалит com.aitutor.backend.dto.student.StudentWorkResponse. */
export interface StudentWorkListItemResponse {
    id: number;
    taskId: number;
    taskPublicId: string;
    taskName: string;
    status: TaskAssignmentStatus;
    deadline: string | null;
    createdAt: string;
    startedAt: string | null;
    completedAt: string | null;
    levels?: string[] | null;
    taskTypes?: Array<{ id: number; name: string; description: string | null; isActive: boolean }> | null;
    topics?: Array<{ id: number; name: string }> | null;
    /** Механика задания (tasks.mechanics). */
    mechanics?: WorkMechanics | null;
    isMixed?: boolean | null;
    /** Количество решённых пунктов. */
    completedItems?: number | null;
    /** Общее количество пунктов. */
    totalItems?: number | null;
}

/** Детальная информация о работе — ответ GET /student/work/{workId}.
 * Зеркалит com.aitutor.backend.dto.student.StudentWorkDetailResponse. */
export interface StudentWorkDetailResponse {
    workId: number;
    taskId: number;
    taskPublicId: string;
    taskName: string;
    /** JSON-контекст задания (tasks.context): материал TEXT/AUDIO и, для аудирования, утверждения. */
    context?: string | null;
    status: TaskAssignmentStatus;
    deadline: string | null;
    startedAt: string | null;
    completedAt: string | null;
    items: StudentTaskItemDto[];
    /** Массив прогресса по каждому пункту — зеркалит StudentItemProgressDto[]. */
    progress: StudentItemProgressDto[];
    /** Уровни CEFR задания (чипы). */
    levels?: string[] | null;
    /** Типы заданий (чипы). */
    taskTypes?: Array<{ id: number; name: string; description: string | null; isActive: boolean }> | null;
    /** Темы (чипы). */
    topics?: Array<{ id: number; name: string }> | null;
    /** Механика задания (tasks.mechanics). */
    mechanics?: WorkMechanics | null;
    /** Флаг смешанного задания. */
    isMixed?: boolean | null;
}

/** Прогресс по одному пункту — зеркалит com.aitutor.backend.dto.student.StudentItemProgressDto. */
export interface StudentItemProgressDto {
    taskItemId: number;
    status: ItemProgressStatus;
    answerAttempts: number;
    hintsGiven: number;
    hintsRemaining: number;
    lastAnswer: string | null;
}

/** Пункт задания для студента (без correctAnswer). */
export interface StudentTaskItemDto {
    id: number;
    prompt: string | null;
    /** JSON-специфика пункта (task_items.data) без эталона (correctAnswer вырезан на бэке). */
    data: string | null;
    /** Есть ключ ответа: для matching — пара; false у «лишнего» утверждения (не единица прогресса). */
    hasAnswerKey: boolean;
    position: number;
}

/** POST /student/work/{workId}/matching/submit — тело запроса (один шаг на всё задание). */
export interface StudentSubmitMatchingRequest {
    /** Пары «цифра+буква» через пробел (например 1A 2B 3C): цифра — позиция пункта, буква — вариант. */
    answer: string;
}

/** Ответ на проверку matching-ответа — POST /student/work/{workId}/matching/submit. */
export interface StudentSubmitMatchingResponse {
    /** Верны ли все пары ответа (вердикт бэкенда). */
    correct: boolean;
    /** Всего попыток (включая текущую). */
    attemptsCount: number;
    /** Закрыта ли работа целиком (все пункты SOLVED/FAILED) — сигнал показать «Завершить». */
    allItemsSolved: boolean;
}

/** POST /student/work/{workId}/items/{itemId}/submit — тело запроса. */
export interface StudentSubmitAnswerRequest {
    answer: string;
    hintsUsed?: number;
}

/** Ответ на проверку ответа — POST /student/work/{workId}/items/{itemId}/submit. */
export interface StudentSubmitAnswerResponse {
    taskItemId: number;
    correct: boolean;
    status: TaskAssignmentStatus;
    attemptsCount: number;
    hintsGiven: number;
    hintsRemaining: number;
    allItemsSolved: boolean;
    /** Подсказка от ИИ (null если ИИ недоступен — free тариф). */
    hint: string | null;
}

/** Результаты работы — ответ GET /student/work/{workId}/summary.
 * Зеркалит com.aitutor.backend.dto.student.StudentWorkSummaryResponse. */
export interface StudentWorkSummaryResponse {
    workId: number;
    taskName?: string;
    status?: TaskAssignmentStatus;
    startedAt?: string | null;
    completedAt?: string | null;
    durationSeconds?: number | null;
    totalItems: number;
    solvedItems?: number;
    firstTryCorrect: number;
    correctAfterHints: number;
    totalHintsGiven: number;
}
