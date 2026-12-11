// Зеркалит DTO бэкенда из пакета com.aitutor.backend.dto.report.

import type { TaskMechanics } from '@/task/types';

export * from './reports-assignment';
export * from './reports-completed';
export * from './reports-exam';

/** GET /teacher/students/{studentId}/work/{workId}/report */
export interface WorkReportDetailDto {
    workId: number;
    studentId: number;
    studentName: string;
    taskId: number;
    taskPublicId: string;
    taskName: string;
    topics: string[];
    taskTypes: string[];
    isMixed: boolean | null;
    /** Механика задания (tasks.mechanics). */
    mechanics?: TaskMechanics | null;
    context: string | null;
    startedAt: string | null;
    completedAt: string | null;
    durationSeconds: number | null;
    errorsCount: number;
    /** Набранные баллы за экзамен (только для экзаменов). */
    score: number | null;
    /** Максимальный балл за экзамен (только для экзаменов). */
    maxScore: number | null;
    items: WorkItemAnswerDto[];
    aiComment: string | null;
}

/** Одна позиция в WorkReportDetailDto */
export interface WorkItemAnswerDto {
    taskItemId: number;
    position: number;
    itemType: string;
    prompt: string | null;
    /** JSON-специфика пункта (task_items.data). */
    data: string | null;
    correctAnswer: string | null;
    studentAnswer: string | null;
    correct: boolean;
    attemptsCount: number | null;
    hintsGiven: number | null;
}
