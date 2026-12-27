import type { LessonLayoutProps } from '@/lesson/types';

import styles from './LessonLayout.module.scss';

// Оболочка страницы урока: заголовок и контент. Обёртка без логики — по гайду это layouts.
// Кнопку назначения учителем и шаги-задания из банка добавит следующий этап
// (docs/create-static-lessons.md, этап 2).
export function LessonLayout({ title, children }: LessonLayoutProps) {
    return (
        <div className={styles.page}>
            <h1 className={styles.title}>{title}</h1>
            {children}
        </div>
    );
}
