import { COURSES } from '@/lesson/data';
import { LessonModuleItem } from '@/lesson/ui/base/LessonModuleItem/LessonModuleItem.tsx';

import type { LessonCourseViewProps } from '@/lesson/types';

import styles from './LessonCourseView.module.scss';

// Страница курса: заголовок и модули со списком уроков. Существование курса гарантирует loader роута.
export function LessonCourseView({ courseId }: LessonCourseViewProps) {
    const course = COURSES.find((item) => item.id === courseId) ?? null;
    if (!course) {
        return null;
    }

    return (
        <div className={styles.page}>
            <h1 className={styles.title}>{course.title}</h1>
            <div className={styles.modules}>
                {course.modules.map((lessonModule) => (
                    <LessonModuleItem key={lessonModule.id} lessonModule={lessonModule} />
                ))}
            </div>
        </div>
    );
}
