import { COURSES } from '@/lesson/data';
import { LessonCourseCard } from '@/lesson/ui/base/LessonCourseCard/LessonCourseCard.tsx';

import styles from './LessonCatalogView.module.scss';

// Каталог курсов: статичный словарь, открыт обеим ролям без проверки роли.
export function LessonCatalogView() {
    return (
        <div className={styles.page}>
            <h1 className={styles.title}>Курсы</h1>
            <div className={styles.courses}>
                {COURSES.map((course) => (
                    <LessonCourseCard key={course.id} course={course} />
                ))}
            </div>
        </div>
    );
}
