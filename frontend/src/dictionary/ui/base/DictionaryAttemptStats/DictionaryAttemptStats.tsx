import { ResultToneValue } from '@/shared/widgets/ResultToneValue/ResultToneValue.tsx';
import type { DictionaryAttemptStatCell, DictionaryAttemptStatsProps } from '@/dictionary/types';

import styles from './DictionaryAttemptStats.module.scss';

// Таблица итогов попытки по дизайну отчёта: Время, Ошибок, Слов, Правильных, Точность.
// Значение null (итог ещё не подведён) показываем прочерком; точность окрашивается по тону
// результата (зелёный/жёлтый/красный — как в таблицах отчётов).
export function DictionaryAttemptStats({ className, stats, accuracyTone }: DictionaryAttemptStatsProps) {
    const cells: ReadonlyArray<DictionaryAttemptStatCell> = [
        ['Время', stats.duration],
        ['Ошибок', stats.errors],
        ['Слов', stats.total],
        ['Правильных', stats.correct],
        ['Точность', stats.accuracy],
    ];

    return (
        <table className={`${styles.table} ${className ?? ''}`}>
            <thead>
                <tr>
                    {cells.map(([label]) => (
                        <th key={label}>{label}</th>
                    ))}
                </tr>
            </thead>
            <tbody>
                <tr>
                    {cells.map(([label, value]) => {
                        const isTonedAccuracy = label === 'Точность' && accuracyTone !== null && value !== null;
                        return (
                            <td key={label}>
                                {isTonedAccuracy
                                    ? <ResultToneValue tone={accuracyTone}>{value}</ResultToneValue>
                                    : (value === null ? '—' : value)}
                            </td>
                        );
                    })}
                </tr>
            </tbody>
        </table>
    );
}
