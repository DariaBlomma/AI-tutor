import type { LessonSectionProps } from '@/lesson/types';

import styles from './LessonSection.module.scss';

// Секция контента урока (например, «Задание 1»): заголовок и содержимое. Без логики.
export function LessonSection({ title, children }: LessonSectionProps) {
    return (
        <section className={styles.section}>
            <h2 className={styles.title}>{title}</h2>
            {children}
        </section>
    );
}
