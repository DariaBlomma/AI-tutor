import { TASK_SOURCE_LINKS } from '@/task/data';
import { taskSourceLabel } from '@/task/types';
import styles from './TaskSourceLine.module.scss';

interface TaskSourceLineProps {
    /** Источник задания (tasks.source): код фиксированного или имя «своего» варианта. */
    source?: string | null;
    /** Ссылка источника (tasks.source_url): только у «своего» варианта; у фиксированных — TASK_SOURCE_LINKS. */
    sourceUrl?: string | null;
}

/**
 * Отдельная серая строка «Источник: …» — не чип, чтобы источник не смешивался с метаданными.
 * У фиксированных источников (ФИПИ / Решу ЕГЭ) ссылка каноническая (TASK_SOURCE_LINKS),
 * у «своего» варианта — tasks.source_url; «Наш сайт» отдаётся без ссылки (задания создаются здесь же).
 */
export function TaskSourceLine({ source, sourceUrl }: TaskSourceLineProps) {
    const label = taskSourceLabel(source);
    if (!label) return null;
    const href = sourceUrl ?? TASK_SOURCE_LINKS[source as keyof typeof TASK_SOURCE_LINKS] ?? null;

    return (
        <div className={styles.line}>
            <span className={styles.label}>Источник:</span>{' '}
            {href ? (
                <a className={styles.link} href={href} target="_blank" rel="noreferrer">
                    {label}
                </a>
            ) : (
                <span>{label}</span>
            )}
        </div>
    );
}
