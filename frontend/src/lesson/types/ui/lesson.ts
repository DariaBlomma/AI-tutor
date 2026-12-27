// Статичный словарь учебного контента (MVP): курс → модуль → урок.
// Контент уроков — статичные view в ui/views, связаны со словарём по id.

import type { ReactNode } from 'react';

/** Курс: slug для адреса страницы, название и упорядоченный список модулей. */
export interface LessonCourse {
    id: string;
    title: string;
    modules: LessonModule[];
}

/** Модуль курса: название, лексическая тема, целевая грамматика и список уроков. */
export interface LessonModule {
    id: string;
    title: string;
    lexicalTopic: string;
    grammar: string;
    lessons: LessonMeta[];
}

/** Урок (метаданные в словаре; контент — статичный view по id). */
export interface LessonMeta {
    id: string;
    title: string;
}

/** Пропсы карточки курса в каталоге. */
export interface LessonCourseCardProps {
    course: LessonCourse;
}

/** Пропсы блока модуля на странице курса. */
export interface LessonModuleItemProps {
    lessonModule: LessonModule;
}

/** Пропсы страницы курса. */
export interface LessonCourseViewProps {
    courseId: string;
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
