import type { SpeakingReviewFormDto, SpeakingReviewSaveRequest } from '@/speaking/types/models';

/** Пропсы страницы проверки устной работы (SpeakingReviewView). */
export interface SpeakingReviewViewProps {
    workId: number;
}

/** Пропсы формы проверки устной работы (SpeakingReviewForm). */
export interface SpeakingReviewFormProps {
    /** Данные формы: задание, максимум балла, сохранённая проверка (если есть). */
    form: SpeakingReviewFormDto;
    /** Сохранение проверки; ошибка бэка приходит в saveError. */
    onSave: (payload: SpeakingReviewSaveRequest) => Promise<unknown>;
    isSaving: boolean;
    saveError: string | null;
}

/** Пропсы блока результата устной работы в отчёте (SpeakingResultSection). */
export interface SpeakingResultSectionProps {
    /** Инструкция задания. */
    taskInstruction: string | null;
    /** Материал задания (для «Интервью» — аудио в context AUDIO). */
    context: string | null;
    /** Вопросы «Диалог-расспроса»; null для остальных механик. */
    questions: string[] | null;
    /** Критерии оценки механики (HTML из rich-редактора); null — механика без критериев. */
    criteria: string | null;
    /** Проверка учителя; null — сохранённой проверки нет. */
    review: WorkReviewForSection | null;
}

/** Проверка учителя для показа в отчёте (подмножество WorkReviewDto без reviewedByName). */
export interface WorkReviewForSection {
    transcriptHtml: string;
    errorsHtml: string | null;
    commentHtml: string | null;
}
