import { Fragment } from 'react';
import type { ReportsExamTableProps } from '@/reports/types/ui';
import {
    formatAttemptDate,
    formatExamAverage,
    formatExamScore,
    formatExamTaskLabel,
    formatMechanic,
    formatMonthLabel,
} from '@/reports/utils';
import { IconClipboard } from '@/shared/icons/IconClipboard.tsx';
import { isControlWork } from '@/task/utils';
import { getResultTone, type ResultTone } from '@/shared/utils';
import { ResultToneValue } from '@/shared/widgets/ResultToneValue/ResultToneValue.tsx';
import styles from './ReportsExamTable.module.scss';

/** Тон попытки по отношению балла к максимуму. */
function attemptTone(score: number, maxScore: number): ResultTone {
    if (maxScore <= 0) return 'low';
    return getResultTone((score / maxScore) * 100);
}

/**
 * Презентационная таблица экзаменационных заданий (вкладка «Экзамен»).
 * Группы по месяцам (внизу группы — «Итого за месяц»), внутри — строки заданий ЕГЭ.
 * Каждая попытка задания — отдельная дата в ячейке «Дата» (кликабельна → drill-down).
 */
export function ReportsExamTable({ months, onDateClick }: ReportsExamTableProps) {
    return (
        <div className={styles.wrapper}>
            <table className={styles.table}>
                <thead>
                    <tr>
                        <th>№ ЕГЭ</th>
                        <th>Тип задания</th>
                        <th>Макс. балл</th>
                        <th>Дата</th>
                        <th>Балл</th>
                        <th>Средн. балл</th>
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
                                    </div>
                                </td>
                            </tr>
                            {month.rows.map((row) => (
                                <tr key={`${row.examTaskNumber}-${row.examTaskName}`} className={styles.taskRow}>
                                    <td>{formatExamTaskLabel(row.examTaskNumber, row.examTaskName)}</td>
                                    <td>{formatMechanic(row.mechanic)}</td>
                                    <td>{formatExamScore(row.maxScore)}</td>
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
                                                <li key={attempt.workId} className={styles.result}>
                                                    <ResultToneValue tone={attemptTone(attempt.score, attempt.maxScore)}>
                                                        {formatExamScore(attempt.score)}
                                                    </ResultToneValue>
                                                </li>
                                            ))}
                                        </ul>
                                    </td>
                                    <td className={styles.avgScore}>{formatExamAverage(row.averageScore)}</td>
                                </tr>
                            ))}
                            <tr className={styles.totalRow}>
                                <td className={styles.totalLabel} colSpan={5}>
                                    Итого за месяц:
                                </td>
                                <td className={styles.totalValue}>{formatExamAverage(month.totalScore)}</td>
                            </tr>
                        </Fragment>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
