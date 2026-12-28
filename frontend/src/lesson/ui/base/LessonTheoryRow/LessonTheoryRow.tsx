import type { LessonTheoryRowProps } from '@/lesson/types';

import styles from './LessonTheoryRow.module.scss';

// Ряд теории урока: две схемы рядом, на узких экранах — переносом. Оба SVG приведены
// к одной пропорции (1024×640), поэтому при равной ширине картинки рендерятся единой
// высотой — без обрезки и подгонки. Без логики — только вёрстка.
export function LessonTheoryRow({ children }: LessonTheoryRowProps) {
    return <div className={styles.row}>{children}</div>;
}
