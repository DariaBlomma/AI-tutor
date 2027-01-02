import type { TeacherDayLessonsFooterProps } from '@/teacher/types';
import styles from './TeacherDayLessonsFooter.module.scss';

export function TeacherDayLessonsFooter({ totalValue, totalSub, onApply }: TeacherDayLessonsFooterProps) {
    return (
        <div className={styles.footer}>
            <div className={styles.row}>
                <span className={styles.label}>Будет списано сегодня:</span>
                <div>
                    <div className={styles.value}>{totalValue}</div>
                    {totalSub && <div className={styles.sub}>{totalSub}</div>}
                </div>
            </div>
            <button type="button" className={styles.apply} onClick={onApply}>
                Закрыть день и применить
            </button>
        </div>
    );
}
