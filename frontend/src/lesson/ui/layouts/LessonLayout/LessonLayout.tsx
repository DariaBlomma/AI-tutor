import type { LessonLayoutProps } from '@/lesson/types';
import { LessonSnowfall } from '@/lesson/ui/base/LessonSnowfall/LessonSnowfall.tsx';

import styles from './LessonLayout.module.scss';

// Оболочка страницы урока: заголовок и контент. Обёртка без логики — по гайду это layouts.
// isFestive включает новогоднее оформление (снежинки + сине-голубые тона); пока вьюха
// ставит его вручную, ни от чего не зависит.
export function LessonLayout({ title, isFestive, children }: LessonLayoutProps) {
    return (
        <div className={isFestive ? `${styles.page} ${styles.festive}` : styles.page}>
            {isFestive && <LessonSnowfall />}
            <h1 className={styles.title}>{title}</h1>
            {children}
        </div>
    );
}
