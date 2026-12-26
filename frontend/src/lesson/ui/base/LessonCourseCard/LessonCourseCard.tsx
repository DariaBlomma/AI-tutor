import { Link } from '@tanstack/react-router';

import type { LessonCourseCardProps } from '@/lesson/types';

import styles from './LessonCourseCard.module.scss';

// Карточка курса в каталоге: название и счётчики модулей/уроков. Без логики.
export function LessonCourseCard({ course }: LessonCourseCardProps) {
    const lessonsCount = course.modules.reduce((total, lessonModule) => total + lessonModule.lessons.length, 0);

    return (
        <Link to="/courses/$courseId" params={{ courseId: course.id }} className={styles.card}>
            <div className={styles.title}>{course.title}</div>
            <div className={styles.meta}>
                {course.modules.length} модулей · {lessonsCount} уроков
            </div>
        </Link>
    );
}
