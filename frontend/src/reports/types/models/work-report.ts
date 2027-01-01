import type { TaskMechanic } from '@/task/types';
import type { WorkRecordingDto, WorkReviewDto } from '@/speaking/types';

/** GET /teacher/students/{studentId}/work/{workId}/report (и ученический вариант того же отчёта). */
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
    /** Источник задания (миграция 044): код фиксированного или имя «своего» варианта. */
    source?: string | null;
    /** Ссылка на источник: только у «своего» варианта (у фиксированных — TASK_SOURCE_LINKS). */
    sourceUrl?: string | null;
    /** Критерии оценки механики (HTML из rich-редактора); null — механика без критериев. */
    examMechanicCriteria: string | null;
    /** Запись устного ответа ученика (пока не удалена очисткой); null — записи нет или механика без записи. */
    recording: WorkRecordingDto | null;
    /** true — запись была, но её удалила ежемесячная очистка. */
    recordingPurged: boolean;
}

/** Одна позиция в WorkReportDetailDto */
export interface WorkItemAnswerDto {
    taskItemId: number;
    position: number;
    /** Механика задания (tasks.mechanic) — определяет, как показывать content. */
    mechanic: TaskMechanic | null;
    prompt: string | null;
    /** JSON-спецификация пункта (task_items.data). */
    data: string | null;
    correctAnswer: string | null;
    studentAnswer: string | null;
    correct: boolean;
    attemptsCount: number | null;
    hintsGiven: number | null;
}
