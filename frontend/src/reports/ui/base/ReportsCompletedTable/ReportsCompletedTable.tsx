import { Fragment } from 'react';
import type { ReportsCompletedTableProps } from '@/reports/types/ui';
import { formatAttemptDate, formatMonthLabel } from '@/reports/utils';
import styles from './ReportsCompletedTable.module.scss';

/**
 * Презентационная таблица выполненных заданий (обычные задачи).
 * Группы по месяцам (в заголовке — средний %), внутри — строки заданий.
 * Каждая попытка задания — отдельная дата в ячейке «Дата» (кликабельна → drill-down).
 */
export function ReportsCompletedTable({ months, onDateClick }: ReportsCompletedTableProps) {
    return (
        <div className={styles.wrapper}>
            <table className={styles.table}>
                <thead>
                    <tr>
                        <th>Механика</th>
                        <th>Грамматика</th>
                        <th>Тема</th>
                        <th>Уровень</th>
                        <th>Дата</th>
                        <th>Результат</th>
                    </tr>
                </thead>
                <tbody>
                    {months.map((month) => (
                        <Fragment key={`${month.year}-${month.month}`}>
                            <tr className={styles.monthRow}>
                                <td className={styles.monthCell} colSpan={6}>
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
                                    <td>{row.mechanic ?? '—'}</td>
                                    <td>{row.grammarTypes.length > 0 ? row.grammarTypes.join(', ') : '—'}</td>
                                    <td>{row.topics.length > 0 ? row.topics.join(', ') : '—'}</td>
                                    <td>{row.levels.length > 0 ? row.levels.join(', ') : '—'}</td>
                                    <td>
                                        <ul className={styles.attempts}>
                                            {row.attempts.map((attempt) => (
                                                <li key={attempt.workId}>
                                                    <button
                                                        type="button"
                                                        className={styles.dateButton}
                                                        onClick={() => onDateClick(attempt.workId)}
                                                    >
                                                        {formatAttemptDate(attempt.completedAt)}
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    </td>
                                    <td>
                                        <ul className={styles.attempts}>
                                            {row.attempts.map((attempt) => (
                                                <li key={attempt.workId} className={styles.result}>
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
