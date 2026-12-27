import { Link } from '@tanstack/react-router';

import type { LessonLessonItemProps } from '@/lesson/types';

import styles from './LessonLessonItem.module.scss';

// Строка урока на странице курса: название-ссылка и чипы уровней/тем/типов. Без логики.
export function LessonLessonItem({ lesson }: LessonLessonItemProps) {
    const chips = [
        ...lesson.levels,
        ...lesson.topics.map((topic) => topic.name),
        ...lesson.taskTypes.map((type) => type.name),
    ];

    return (
        <section className={styles.item}>
            <Link to="/lessons/$lessonId" params={{ lessonId: lesson.slug }} className={styles.link}>
                {lesson.title}
            </Link>
            {chips.length > 0 && (
                <div className={styles.chips}>
                    {chips.map((chip) => (
                        <span key={chip} className={styles.chip}>{chip}</span>
                    ))}
                </div>
            )}
        </section>
    );
}
