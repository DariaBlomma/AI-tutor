// Учебный каталог из БД: курс → уроки (модулей нет). Контент страниц уроков —
// статичные view на фронте, связаны с записями БД по слагу.

import type { ReactNode } from 'react';

import type { CefrLevel } from '@/shared/data';
import type { GrammarType, Topic } from '@/task/types';

/** Курс учебного каталога (таблица courses, тот же справочник, что и плейлисты банка). */
export interface LessonCatalogCourse {
    id: number;
    name: string;
    /** Уроки курса в порядке sort_order. */
    lessons: LessonMeta[];
}

/** Урок из БД: слаг — мост «запись в БД → фронтовая вьюха». */
export interface LessonMeta {
    id: number;
    slug: string;
    title: string;
    sortOrder: number;
    levels: CefrLevel[];
    topics: Topic[];
    /** Грамматические типы (task_types на бэке — имя поля совпадает с DTO). */
    taskTypes: GrammarType[];
}

/** Пропсы карточки курса в каталоге. */
export interface LessonCourseCardProps {
    course: LessonCatalogCourse;
}

/** Пропсы каталога курсов. */
export interface LessonCatalogViewProps {
    courses: LessonCatalogCourse[];
}

/** Пропсы строки урока на странице курса. */
export interface LessonLessonItemProps {
    lesson: LessonMeta;
}

/** Пропсы формы создания урока на странице курса. */
export interface LessonCreateLessonFormProps {
    course: LessonCatalogCourse;
    /** Вызывается после успешного создания урока (обновить данные курса). */
    onCreated: () => void;
}

/** Пропсы страницы курса. */
export interface LessonCourseViewProps {
    course: LessonCatalogCourse;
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
