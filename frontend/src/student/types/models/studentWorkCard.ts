import { ExecutionVariant } from '@/task/types';
import type { TaskAssignmentStatus, TaskMechanic } from '@/task/types';

// Модель для отображения карточки работы студента в UI.
// Преобразуется из StudentWorkResponse (сырой DTO с API).
export interface StudentWorkCard {
    id: number;
    taskPublicId: string;
    taskName: string;
    status: TaskAssignmentStatus;
    rawStatus: TaskAssignmentStatus;
    /** Вариант выполнения: тренировка или контрольная (задаётся при назначении). */
    executionVariant?: ExecutionVariant | null;
    deadline: string | null; // ISO-8601
    createdAt: string; // ISO-8601, date when assignment was created
    completedAt: string | null; // ISO-8601, date when assignment was completed
    teacherName?: string | null;
    // Чипы задания (как в TaskSummaryResponse)
    levels?: string[] | null;
    taskTypes?: Array<{ id: number; name: string; description: string | null; isActive: boolean }> | null;
    topics?: Array<{ id: number; name: string }> | null;
    /** Механика задания (tasks.mechanic, на уровне Task). */
    mechanic?: TaskMechanic | null;
    isMixed?: boolean | null;
    /** Имя экзамен-механики из каталога (exam_mechanics.name, как в дропдауне); null для обычных заданий. */
    examMechanicName?: string | null;
    completedItems: number;
    totalItems: number;
}
