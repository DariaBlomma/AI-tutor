import type { TaskMechanic } from '@/task/types';
import type {
    AudioTranscriptionDto,
    SpeakingReviewFormDto,
    SpeakingReviewSaveRequest,
    WorkRecordingDto,
} from '@/speaking/types/models';

/** Пропсы страницы проверки устной работы (SpeakingReviewView). */
export interface SpeakingReviewViewProps {
    workId: number;
    /** Ученик работы (id из пути роута): «К отчётам» возвращает на /reports с фильтром по нему. */
    studentId?: number | null;
}

/** Пропсы формы проверки устной работы (SpeakingReviewForm). */
export interface SpeakingReviewFormProps {
    /** Данные формы: задание, максимум балла, сохранённая проверка (если есть). */
    form: SpeakingReviewFormDto;
    /** Сохранение проверки; ошибка бэка приходит в saveError. */
    onSave: (payload: SpeakingReviewSaveRequest) => Promise<unknown>;
    isSaving: boolean;
    saveError: string | null;
    /** Повтор расшифровки после сбоя — для блока «Ответ ученика» внутри формы. */
    onRetryTranscription?: () => void;
    isRetryingTranscription?: boolean;
    retryTranscriptionError?: string | null;
}

/** Пропсы блока «Ответ ученика» (SpeakingAnswerBlock): запись и статус её расшифровки. */
export interface SpeakingAnswerBlockProps {
    /** Класс корневого элемента (отступы задаёт экран). */
    className?: string;
    /** Механика работы; для механик без записи блок не показывается. */
    mechanic: TaskMechanic;
    /** Запись устного ответа; null — записи нет (тогда показывается надпись-замещение). */
    recording: WorkRecordingDto | null;
    /** true — запись была, но её удалила ежемесячная очистка. */
    recordingPurged: boolean;
    /** Автоматическая расшифровка; в отчётах не передаётся — ученику достаётся только версия учителя. */
    transcription?: AudioTranscriptionDto | null;
    /** Повтор расшифровки после сбоя (только в форме проверки). */
    onRetryTranscription?: () => void;
    isRetryingTranscription?: boolean;
    retryTranscriptionError?: string | null;
}

/** Пропсы блока результата устной работы в отчёте (SpeakingResultSection). */
export interface SpeakingResultSectionProps {
    /** Механика задания. */
    mechanic: TaskMechanic;
    /** Инструкция задания. */
    taskInstruction: string | null;
    /** Материал задания (для «Интервью» — аудио в context AUDIO). */
    context: string | null;
    /** Вопросы «Диалог-расспроса»; null для остальных механик. */
    questions: string[] | null;
    /** Критерии оценки механики (HTML из rich-редактора); null — механика без критериев. */
    criteria: string | null;
    /** Запись устного ответа ученика; null — записи нет. */
    recording: WorkRecordingDto | null;
    /** true — запись была, но её удалила ежемесячная очистка. */
    recordingPurged: boolean;
    /** Проверка учителя; null — сохранённой проверки нет. */
    review: WorkReviewForSection | null;
}

/** Проверка учителя для показа в отчёте (подмножество WorkReviewDto без reviewedByName). */
export interface WorkReviewForSection {
    transcriptHtml: string;
    errorsHtml: string | null;
    commentHtml: string | null;
}
