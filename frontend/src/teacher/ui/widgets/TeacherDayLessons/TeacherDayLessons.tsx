import { useCallback, useMemo, useState } from 'react';
import styles from './TeacherDayLessons.module.scss';
import type { TeacherDayLesson, TeacherDayLessonsBillable } from '@/teacher/types';
import { TeacherDayLessonStatus } from '@/teacher/types';import { getDayLessonsBillable, getDayLessonsBillableLabel, getDayLessonsSubLabel, getDayLessonsSummary, formatDayLessonPrice } from '@/teacher/utils';
import { useTeacherDayLessons } from '@/teacher/hooks';
import { TeacherDayLessonsDateNav } from '@/teacher/ui/base/TeacherDayLessonsDateNav/TeacherDayLessonsDateNav.tsx';
import { TeacherDayLessonsSummary } from '@/teacher/ui/base/TeacherDayLessonsSummary/TeacherDayLessonsSummary.tsx';
import { TeacherDayLessonCard } from '@/teacher/ui/base/TeacherDayLessonCard/TeacherDayLessonCard.tsx';
import { TeacherDayLessonsFooter } from '@/teacher/ui/base/TeacherDayLessonsFooter/TeacherDayLessonsFooter.tsx';

export function TeacherDayLessons() {
    const { dateLabel, lessons } = useTeacherDayLessons();

    // Отметки статусов: локальный стейт поверх данных, до появления API закрытия дня.
    const [statuses, setStatuses] = useState<Record<number, TeacherDayLessonStatus>>(() => initialStatuses(lessons));

    const handleStatusChange = useCallback((id: number, status: TeacherDayLessonStatus) => {
        setStatuses((prev) => ({ ...prev, [id]: status }));
    }, []);

    // TODO: «Закрыть день и применить» — транзакции списания, переносы, балансы (будущее API).
    const handleApply = useCallback(() => {}, []);

    // Действующие занятия: локальные отметки поверх статусов из данных.
    const markedLessons = useMemo(
        () => lessons.map((lesson) => ({ ...lesson, status: statuses[lesson.id] ?? null })),
        [lessons, statuses],
    );

    const summary = useMemo(() => getDayLessonsSummary(markedLessons), [markedLessons]);
    const billable: TeacherDayLessonsBillable = useMemo(() => getDayLessonsBillable(markedLessons), [markedLessons]);

    return (
        <div className={styles.widget}>
            <div className={styles.widgetTitle}>Занятия на день</div>
            <div className={styles.body}>
                <div className={styles.list}>
                    {markedLessons.map((lesson) => (
                        <TeacherDayLessonCard key={lesson.id} lesson={lesson} onStatusChange={handleStatusChange} />
                    ))}
                </div>
                <div className={styles.side}>
                    <TeacherDayLessonsDateNav
                        dateLabel={dateLabel}
                        subLabel={getDayLessonsSubLabel(markedLessons)}
                        prevDisabled={false}
                        nextDisabled
                        onPrev={() => {}}
                        onNext={() => {}}
                    />
                    <TeacherDayLessonsSummary summary={summary} />
                    <div className={styles.footerSlot}>
                        <TeacherDayLessonsFooter
                            totalValue={formatDayLessonPrice(billable.total)}
                            totalSub={getDayLessonsBillableLabel(markedLessons)}
                            onApply={handleApply}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}

// Начальные отметки — из статусов в данных.
function initialStatuses(lessons: TeacherDayLesson[]): Record<number, TeacherDayLessonStatus> {
    const result: Record<number, TeacherDayLessonStatus> = {};
    lessons.forEach((lesson) => {
        if (lesson.status != null) result[lesson.id] = lesson.status;
    });
    return result;
}
