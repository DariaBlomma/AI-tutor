// Урок учебного каталога из БД: DTO GET /api/catalog (зеркало LessonSummaryResponse).
// Слаг — стабильный идентификатор, по которому фронт решает, какую вьюху рисовать.

import type { CefrLevel } from '@/shared/data';
import type { GrammarType, Topic } from '@/task/types';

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
