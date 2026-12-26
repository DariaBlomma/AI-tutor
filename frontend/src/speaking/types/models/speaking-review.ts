// Зеркалит DTO бэкенда из пакета com.aitutor.backend.dto.speaking.

import type { TaskMechanic } from '@/task/types';
import type { AudioTranscriptionDto, WorkRecordingDto } from './work-recording.ts';

/** Проверка учителя устной работы (work_reviews, 1:1 к student_work). */
export interface WorkReviewDto {
    transcriptHtml: string;
    /** Балл 0..maxScore экзамен-механики. */
    score: number;
    errorsHtml: string | null;
    commentHtml: string | null;
    /** Учитель, сохранивший проверку (ФИО для показа). */
    reviewedByName: string | null;
    updatedAt: string | null;
}

/** GET /teacher/works/{workId}/speaking-review — данные формы проверки устной работы. */
export interface SpeakingReviewFormDto {
    workId: number;
    taskId: number;
    taskPublicId: string;
    taskName: string;
    taskInstruction: string | null;
    mechanic: TaskMechanic;
    /** Общий материал задания (для «Интервью» — аудио в context AUDIO). */
    context: string | null;
    /** Вопросы «Диалог-расспроса» по порядку; пусто для «Интервью». */
    questions: string[];
    /** Максимум балла (exam_mechanics.scoring.maxScore); null — механика не задала максимум. */
    maxScore: number | null;
    /** Критерии оценки механики (HTML из rich-редактора); null — механика без критериев. */
    criteria: string | null;
    /** Сохранённая проверка; null — работа ещё не проверена. */
    review: WorkReviewDto | null;
    /** Запись устного ответа ученика; null — записи нет или её удалила очистка. */
    recording: WorkRecordingDto | null;
    /** true — запись была, но её удалила ежемесячная очистка (иначе аудио сдано вне сайта). */
    recordingPurged: boolean;
    /** Автоматическая расшифровка записи; null — записи нет или расшифровка выключена. */
    transcription: AudioTranscriptionDto | null;
    studentName: string;
}

/** PUT /teacher/works/{workId}/speaking-review — сохранение проверки (апсерт). */
export interface SpeakingReviewSaveRequest {
    transcriptHtml: string;
    score: number;
    errorsHtml?: string | null;
    commentHtml?: string | null;
}
