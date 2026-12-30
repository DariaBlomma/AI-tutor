import type { LessonSectionProps } from '@/lesson/types';

import styles from './LessonSection.module.scss';

// Секция контента урока: содержимое и заголовок — только если задан (пустой — без h2).
export function LessonSection({ title, children }: LessonSectionProps) {
    return (
        <section className={styles.section}>
            {title && <h2 className={styles.title}>{title}</h2>}
            {children}
        </section>
    );
}
