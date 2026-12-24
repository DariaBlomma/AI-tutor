import { ExecutionVariant } from '@/task/types';
import type { TaskAssignmentStatus, TaskMechanic } from '@/task/types';

// Карточка назначения задания ученику для страницы отчётов.
// Зеркалит com.aitutor.backend.dto.student.StudentWorkResponse.
export interface ReportsAssignmentResponse {
    id: number;
    taskId: number;
    taskPublicId: string;
    taskName: string;
    status: TaskAssignmentStatus;
    /** Вариант выполнения: тренировка или контрольная (задаётся при назначении). */
    executionVariant?: ExecutionVariant | null;
    deadline: string | null;
    createdAt: string;
    startedAt: string | null;
    completedAt: string | null;
    /** Уровни CEFR задания (чипы в карточке). */
    levels?: string[] | null;
    /** Типы заданий (чипы). */
    taskTypes?: Array<{ id: number; name: string; description: string | null; isActive: boolean }> | null;
    /** Темы (чипы). */
    topics?: Array<{ id: number; name: string }> | null;
    /** Механика задания (tasks.mechanic, на уровне Task). */
    mechanic: TaskMechanic;
    /** Флаг смешанного задания. */
    isMixed?: boolean | null;
    /** Имя экзамен-механики из каталога (exam_mechanics.name, как в дропдауне); null для обычных заданий. */
    examMechanicName?: string | null;
    /** Количество решённых пунктов. */
    completedItems?: number | null;
    /** Общее количество пунктов. */
    totalItems?: number | null;
}

// Spring Page<ReportsAssignmentResponse> — пагинированный ответ списка назначений.
export interface ReportsAssignmentPage {
    content: ReportsAssignmentResponse[];
    totalElements: number;
    totalPages: number;
    number: number;
    size: number;
}
