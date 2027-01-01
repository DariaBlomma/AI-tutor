// Урок учебного каталога из БД: DTO GET /api/catalog (зеркало LessonSummaryResponse).
// Слаг — стабильный идентификатор, по которому фронт решает, какую вьюху рисовать.

import type { CefrLevel } from '@/shared/data';
import type { GrammarType, Topic } from '@/task/types';

/** Стиль оформления урока (зеркало Java-enum LessonStyle бэкенда). */
export enum LessonStyle {
    CASUAL = 'CASUAL',
    NEW_YEAR = 'NEW_YEAR',
}

/** Урок из БД: слаг — мост «запись в БД → фронтовая вьюха». */
export interface LessonMeta {
    id: number;
    slug: string;
    title: string;
    /** Владелец курса урока — фронт прячет правку/удаление на чужих уроках (админ может любой). */
    teacherId?: number | null;
    sortOrder: number;
    levels: CefrLevel[];
    topics: Topic[];
    /** Грамматические типы (task_types на бэке — имя поля совпадает с DTO). */
    taskTypes: GrammarType[];
    /** Стиль оформления урока (новогодний / обычный); в старых данных может отсутствовать. */
    style?: LessonStyle;
    /** Собран ли контент секций (сам контент в список каталога не входит). */
    hasContent?: boolean;
}

/** Деталь урока: мета + контент секций (JSON-строка; null — ещё не собран). */
export interface LessonDetail extends LessonMeta {
    /** Курс, в котором лежит урок (LessonResponse бэкенда; для возврата после сохранения). */
    courseId: number;
    content: string | null;
}
