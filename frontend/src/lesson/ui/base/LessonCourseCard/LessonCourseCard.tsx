import { Link } from '@tanstack/react-router';

import type { LessonCourseCardProps } from '@/lesson/types';

import styles from './LessonCourseCard.module.scss';

// Карточка курса в каталоге: название и счётчик уроков. Без логики.
export function LessonCourseCard({ course }: LessonCourseCardProps) {
    return (
        <Link to="/courses/$courseId" params={{ courseId: String(course.id) }} className={styles.card}>
            <div className={styles.title}>{course.name}</div>
            <div className={styles.meta}>{course.lessons.length} уроков</div>
        </Link>
    );
}
