// Пропсы UI модуля lesson (статичные страницы уроков). DTO урока (LessonMeta) —
// в types/models; тип курса с уроками — у владельца, в '@/course/types'.

import type { ReactNode } from 'react';

import type { LessonMeta } from '../models/lesson';

/** Пропсы строки урока на странице курса. */
export interface LessonLessonItemProps {
    lesson: LessonMeta;
}

/** Пропсы формы создания урока на странице курса. */
export interface LessonCreateFormProps {
    courseId: number;
    /** Вызывается после успешного создания урока (обновить данные курса). */
    onCreated: () => void;
}

/** Пропсы страницы-заглушки урока, для которого вьюха ещё не готова. */
export interface LessonPlaceholderViewProps {
    lesson: LessonMeta;
}

/** Пропсы оболочки страницы урока. */
export interface LessonLayoutProps {
    title: string;
    children: ReactNode;
}

/** Пропсы секции контента урока (например, «Задание 1»). */
export interface LessonSectionProps {
    title: string;
    children: ReactNode;
}

/** Пропсы ряда карточек заданий банка в уроке. */
export interface LessonTaskCardsProps {
    /** Id заданий банка для текущего окружения. */
    taskIds: number[];
    /** Слаг урока — карточка ученика передаёт его в ?from= для возврата «к уроку». */
    lessonId: string;
}

/** Блок «Вопросы для обсуждения» урока: основной вопрос и Follow-up. */
export interface SpeakingQuestionGroup {
    id: string;
    question: string;
    followUp: string;
}

/** Пропсы переиспользуемого блока вопросов для обсуждения (стили общие для уроков). */
export interface LessonSpeakingBlockProps {
    /** Необязательный заголовок блока (например, «Speaking»). */
    title?: string;
    questions: SpeakingQuestionGroup[];
}

/** Пропсы картинки урока. */
export interface LessonImageProps {
    src: string;
    alt: string;
}

/** Пропсы кнопки назначения всех заданий урока. */
export interface LessonAssignButtonProps {
    /** Id заданий банка для текущего окружения. */
    taskIds: number[];
}
