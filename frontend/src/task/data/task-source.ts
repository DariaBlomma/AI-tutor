import { TaskSource } from '@/task/types';

/** Канонические ссылки фиксированных источников задания (миграция 044).
 * «Наш сайт» — ссылка не нужна (задания создаются прямо здесь),
 * у «своего» варианта ссылка своя у каждого задания (tasks.source_url). */
export const TASK_SOURCE_LINKS: Record<TaskSource, string | null> = {
    [TaskSource.FIPI]: 'https://fipi.ru/',
    [TaskSource.RESHU_EGE]: 'https://en-ege.sdamgia.ru/',
    [TaskSource.OUR_SITE]: null,
};
