import { Fragment } from 'react';
import type { ReportsCompletedTableProps, ResultTone } from '@/reports/types/ui';
import { formatAttemptDate, formatMechanic, formatMonthLabel, getResultTone } from '@/reports/utils';
import { IconClipboard } from '@/shared/icons/IconClipboard.tsx';
import { isControlWork } from '@/task/utils';
import { TASK_SOURCE_LINKS } from '@/task/data';
import { taskSourceLabel } from '@/task/types';
import styles from './ReportsCompletedTable.module.scss';

/** Соответствие тона результата CSS-классу модуля. */
const TONE_CLASS: Record<ResultTone, string> = {
    low: styles.toneLow,
    belowAverage: styles.toneBelowAverage,
    average: styles.toneAverage,
    good: styles.toneGood,
    perfect: styles.tonePerfect,
};

/**
 * Презентационная таблица выполненных заданий (обычные задачи).
 * Группы по месяцам (в заголовке — средний %), внутри — строки заданий.
 * Каждая попытка задания — отдельная дата в ячейке «Дата» (кликабельна → drill-down).
 */
export function ReportsCompletedTable({ months, onDateClick }: ReportsCompletedTableProps) {
    // Источник строки: у «своего» варианта ссылка — tasks.source_url, у фиксированных — каноническая.
    const sourceHref = (source: string | null | undefined, sourceUrl: string | null | undefined): string | null =>
        source ? (sourceUrl ?? TASK_SOURCE_LINKS[source as keyof typeof TASK_SOURCE_LINKS] ?? null) : null;

    return (
        <div className={styles.wrapper}>
            <table className={styles.table}>
                <thead>
                    <tr>
                        <th>Механика</th>
                        <th>Грамматика</th>
                        <th>Тема</th>
                        <th>Уровень</th>
                        <th>Источник</th>
                        <th>Дата</th>
                        <th>Результат</th>
                    </tr>
                </thead>
                <tbody>
                    {months.map((month) => (
                        <Fragment key={`${month.year}-${month.month}`}>
                            <tr className={styles.monthRow}>
                                <td className={styles.monthCell} colSpan={7}>
                                    <div className={styles.monthInner}>
                                        <span className={styles.monthName}>
                                            {formatMonthLabel(month.year, month.month)}
                                        </span>
                                        <span className={styles.monthAvg}>
                                            Средний %: {month.averagePercent}%
                                        </span>
                                    </div>
                                </td>
                            </tr>
                            {month.rows.map((row, rowIndex) => (
                                <tr key={rowIndex} className={styles.taskRow}>
                                    <td>{formatMechanic(row.mechanic)}</td>
                                    <td>{row.grammarTypes.length > 0 ? row.grammarTypes.join(', ') : '—'}</td>
                                    <td>{row.topics.length > 0 ? row.topics.join(', ') : '—'}</td>
                                    <td>{row.levels.length > 0 ? row.levels.join(', ') : '—'}</td>
                                    <td>
                                        {row.source ? (
                                            sourceHref(row.source, row.sourceUrl) ? (
                                                <a
                                                    className={styles.sourceLink}
                                                    href={sourceHref(row.source, row.sourceUrl) ?? undefined}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                >
                                                    {taskSourceLabel(row.source)}
                                                </a>
                                            ) : (
                                                taskSourceLabel(row.source)
                                            )
                                        ) : '—'}
                                    </td>
                                    <td>
                                        <ul className={styles.attempts}>
                                            {row.attempts.map((attempt) => (
                                                <li key={attempt.workId} className={styles.attempt}>
                                                    <button
                                                        type="button"
                                                        className={styles.dateButton}
                                                        onClick={() => onDateClick(attempt.workId)}
                                                    >
                                                        {formatAttemptDate(attempt.completedAt)}
                                                    </button>
                                                    {isControlWork(attempt.executionVariant) && (
                                                        <IconClipboard
                                                            className={styles.controlIcon}
                                                            title="Контрольная работа"
                                                        />
                                                    )}
                                                </li>
                                            ))}
                                        </ul>
                                    </td>
                                    <td>
                                        <ul className={styles.attempts}>
                                            {row.attempts.map((attempt) => (
                                                <li
                                                    key={attempt.workId}
                                                    className={`${styles.result} ${TONE_CLASS[getResultTone(attempt.percent)]}`}
                                                >
                                                    {attempt.correctItems}/{attempt.totalItems} · {attempt.percent}%
                                                </li>
                                            ))}
                                        </ul>
                                    </td>
                                </tr>
                            ))}
                        </Fragment>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
