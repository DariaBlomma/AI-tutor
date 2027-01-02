import type { TeacherDayLessonsDateNavProps } from '@/teacher/types';
import styles from './TeacherDayLessonsDateNav.module.scss';

export function TeacherDayLessonsDateNav({ dateLabel, subLabel, prevDisabled, nextDisabled, onPrev, onNext }: TeacherDayLessonsDateNavProps) {
    return (
        <div className={styles.nav}>
            <button type="button" className={styles.arrow} onClick={onPrev} disabled={prevDisabled}>
                ‹
            </button>
            <div className={styles.current}>
                <div className={styles.main}>{dateLabel}</div>
                <div className={styles.sub}>{subLabel}</div>
            </div>
            <button type="button" className={styles.arrow} onClick={onNext} disabled={nextDisabled}>
                ›
            </button>
        </div>
    );
}
