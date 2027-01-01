// Каталог курсов из БД: курс → уроки (уроки живут в модуле lesson, курс — их контейнер).
import type { LessonMeta } from '@/lesson/types';

/** Курс учебного каталога (таблица courses, тот же справочник, что и плейлисты банка). */
export interface CourseCatalogCourse {
    id: number;
    name: string;
    /** Владелец курса — фронт прячет правку/удаление на чужих курсах (админ может любой). */
    teacherId?: number | null;
    /** Уроки курса в порядке sort_order. */
    lessons: LessonMeta[];
}
