import { Fragment } from 'react';

import { ResultToneValue } from '@/shared/widgets/ResultToneValue/ResultToneValue.tsx';
import { IconFlame } from '@/shared/icons';
import { formatMonthLabel, getResultTone, studentDisplayName } from '@/shared/utils';
import type { DictionaryStatisticsTableProps, VocabularyStatisticsStudent } from '@/dictionary/types';
import { formatDictionaryHistoryDate, getDictionaryHistoryScore } from '@/dictionary/utils';

import styles from './DictionaryStatisticsTable.module.scss';

// Таблица истории и статистики словаря (дизайн dictionary_history_statistics.md): месяцы строкой
// сверху (как в таблицах отчётов), под каждым — ученики с тренировками в месяце. Итоги (streak,
// выучено, точность) считаются по всему словарю и повторяются в каждом месяце; ячейка истории —
// список тренировок месяца, точность в тоне результата, «На проверке» у непроверенного
// «Произношения». Данные не загружает.
export function DictionaryStatisticsTable({ statistics }: DictionaryStatisticsTableProps) {
    const showTable = statistics.months.length > 0;

    return (
        <div className={styles.wrapper}>
            {!showTable && <p className={styles.notice}>Пока нет завершённых тренировок.</p>}
            {showTable && (
                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th>Ученик</th>
                            <th>Streak</th>
                            <th>Выучено</th>
                            <th>Точность</th>
                            <th>История тренировок</th>
                        </tr>
                    </thead>
                    <tbody>
                        {statistics.months.map((month) => (
                            <Fragment key={`${month.year}-${month.month}`}>
                                <tr className={styles.monthRow}>
                                    <td className={styles.monthCell} colSpan={5}>
                                        {formatMonthLabel(month.year, month.month)}
                                    </td>
                                </tr>
                                {month.students.map((row) => (
                                    <StudentRow
                                        key={row.student.id}
                                        row={row}
                                        wordCount={statistics.wordCount}
                                    />
                                ))}
                            </Fragment>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}

/** Строка ученика: итоги в объединённых ячейках, все тренировки месяца списком в ячейке истории. */
function StudentRow({ row, wordCount }: { row: VocabularyStatisticsStudent; wordCount: number }) {
    return (
        <tr>
            <td rowSpan={row.attempts.length}>{studentDisplayName(row.student)}</td>
            <td rowSpan={row.attempts.length}>
                <span className={styles.streak} title="Дни подряд с тренировкой">
                    <IconFlame width={16} height={16} className={styles.streakIcon} />
                    {row.streak}
                </span>
            </td>
            <td rowSpan={row.attempts.length}>{row.learnedWords} / {wordCount}</td>
            <td rowSpan={row.attempts.length}>
                {row.accuracyPercent == null ? (
                    <span className={styles.noValue}>—</span>
                ) : (
                    <ResultToneValue tone={getResultTone(row.accuracyPercent)}>{row.accuracyPercent}%</ResultToneValue>
                )}
            </td>
            <td>
                <ul className={styles.history}>
                    {row.attempts.map((attempt) => {
                        const score = getDictionaryHistoryScore(attempt);
                        return (
                            <li key={attempt.id} className={styles.attempt}>
                                <span className={styles.date}>{formatDictionaryHistoryDate(attempt.completedAt)}</span>
                                {score && <span className={styles.score}>{score}</span>}
                                {attempt.accuracyPercent == null ? (
                                    <span className={styles.pending}>На проверке</span>
                                ) : (
                                    <ResultToneValue tone={getResultTone(attempt.accuracyPercent)}>
                                        ({attempt.accuracyPercent}%)
                                    </ResultToneValue>
                                )}
                            </li>
                        );
                    })}
                </ul>
            </td>
        </tr>
    );
}
