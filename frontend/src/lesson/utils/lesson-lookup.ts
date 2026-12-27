import { COURSES } from '@/lesson/data';
import type { LessonMeta } from '@/lesson/types';

/** Ищет урок в статичном словаре курсов по id — чтобы названия уроков
 *  выводились из словаря, а не дублировались в статичных view уроков. */
export function getLessonById(lessonId: string): LessonMeta | null {
    for (const course of COURSES) {
        for (const lessonModule of course.modules) {
            const lesson = lessonModule.lessons.find((item) => item.id === lessonId);
            if (lesson) {
                return lesson;
            }
        }
    }
    return null;
}

/** Выбирает список id заданий для текущего окружения (банки дева и прода разные). */
export function getTaskIdsForEnvironment(
    idsByEnv: Record<'dev' | 'prod', number[]>,
    isProd: boolean,
): number[] {
    return isProd ? idsByEnv.prod : idsByEnv.dev;
}
