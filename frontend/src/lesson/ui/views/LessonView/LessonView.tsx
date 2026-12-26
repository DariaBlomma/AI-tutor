import type { LessonViewProps } from '@/lesson/types';

import styles from './LessonView.module.scss';

// Оболочка страницы урока: заголовок и контент. Кнопку назначения учителем и шаги-задания
// из банка добавит следующий этап (docs/create-static-lessons.md, этап 2).
export function LessonView({ title, children }: LessonViewProps) {
    return (
        <div className={styles.page}>
            <h1 className={styles.title}>{title}</h1>
            {children}
        </div>
    );
}
