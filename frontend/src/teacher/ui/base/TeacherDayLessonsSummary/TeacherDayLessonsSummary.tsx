import type { TeacherDayLessonsSummary, TeacherDayLessonsSummaryProps } from '@/teacher/types';
import styles from './TeacherDayLessonsSummary.module.scss';

// Сводка дня: три карточки статусов (проведено / пропуск / перенос).
const SUMMARY_CARDS: Array<{ key: keyof TeacherDayLessonsSummary; label: string; tone: 'ok' | 'err' | 'warn' }> = [
    { key: 'doneCount', label: 'Проведено', tone: 'ok' },
    { key: 'noShowCount', label: 'Пропуск', tone: 'err' },
    { key: 'rescheduledCount', label: 'Перенос', tone: 'warn' },
];

const VALUE_TONE_CLASS = {
    ok: 'valueOk',
    err: 'valueErr',
    warn: 'valueWarn',
} as const;

export function TeacherDayLessonsSummary({ summary }: TeacherDayLessonsSummaryProps) {
    return (
        <div className={styles.grid}>
            {SUMMARY_CARDS.map((card) => (
                <div key={card.key} className={styles.card}>
                    <div className={`${styles.value} ${styles[VALUE_TONE_CLASS[card.tone]]}`}>{summary[card.key]}</div>
                    <div className={styles.label}>{card.label}</div>
                </div>
            ))}
        </div>
    );
}
