import { LessonCourseCard } from '@/lesson/ui/base/LessonCourseCard/LessonCourseCard.tsx';
import type { LessonCatalogViewProps } from '@/lesson/types';

import styles from './LessonCatalogView.module.scss';

// Каталог курсов из БД: карточки курсов. Пока курсов нет — пустое состояние
// (курс создаётся в попапе банка заданий, уроки — на странице курса).
export function LessonCatalogView({ courses }: LessonCatalogViewProps) {
    return (
        <div className={styles.page}>
            <h1 className={styles.title}>Курсы</h1>
            {courses.length === 0 && (
                <p className={styles.empty}>Пока нет курсов. Курс создаётся в банке заданий — «Добавить в курс».</p>
            )}
            <div className={styles.courses}>
                {courses.map((course) => (
                    <LessonCourseCard key={course.id} course={course} />
                ))}
            </div>
        </div>
    );
}
