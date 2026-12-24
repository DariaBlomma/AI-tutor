// Зеркалит DTO бэкенда из пакета com.aitutor.backend.dto.report.

import type { TaskMechanic } from '@/task/types';
import type { WorkReviewDto } from '@/speaking/types';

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
    /** Инструкция задания («что нужно сделать») — показывается в отчёте устных работ. */
    taskInstruction: string | null;
    topics: string[];
    taskTypes: string[];
    isMixed: boolean | null;
    /** Механика задания (tasks.mechanic, на уровне Task). */
    mechanic: TaskMechanic;
    context: string | null;
    startedAt: string | null;
    completedAt: string | null;
    durationSeconds: number | null;
    errorsCount: number;
    /** Набранные баллы (экзамен — по модели scoring; устные — из проверки учителя). */
    score: number | null;
    /** Максимальный балл (экзамен — по модели scoring; устные — maxScore механики). */
    maxScore: number | null;
    items: WorkItemAnswerDto[];
    aiComment: string | null;
    /** Проверка учителя устной работы (null для остальных механик). */
    speakingReview: WorkReviewDto | null;
    /** Вопросы устного «Диалог-расспроса» (null для остальных механик). */
    speakingQuestions: string[] | null;
    /** Имя экзамен-механики из каталога (exam_mechanics.name, как в дропдауне); null для обычных заданий. */
    examMechanicName: string | null;
    /** Критерии оценки механики (HTML из rich-редактора); null — механика без критериев. */
    examMechanicCriteria: string | null;
}

/** Одна позиция в WorkReportDetailDto */
export interface WorkItemAnswerDto {
    taskItemId: number;
    position: number;
    /** Механика задания (tasks.mechanic) — определяет, как показывать content. */
    mechanic: TaskMechanic | null;
    prompt: string | null;
    /** JSON-специфика пункта (task_items.data). */
    data: string | null;
    correctAnswer: string | null;
    studentAnswer: string | null;
    correct: boolean;
    attemptsCount: number | null;
    hintsGiven: number | null;
}
