import type { TeacherDayLessonCardProps } from '@/teacher/types';
import { TeacherDayLessonStatus } from '@/teacher/types';
import { TEACHER_DAY_LESSON_STATUS_META } from '@/teacher/data';
import { formatDayLessonPrice, getDayLessonComment, getDayLessonPrice } from '@/teacher/utils';
import { getInitials } from '@/shared/utils';
import styles from './TeacherDayLessonCard.module.scss';

const STATUS_CARD_CLASS: Record<TeacherDayLessonStatus, string> = {
    [TeacherDayLessonStatus.DONE]: styles.statusDone,
    [TeacherDayLessonStatus.NO_SHOW]: styles.statusNoShow,
    [TeacherDayLessonStatus.RESCHEDULED]: styles.statusRescheduled,
};

const STATUS_BTN_ACTIVE_CLASS: Record<TeacherDayLessonStatus, string> = {
    [TeacherDayLessonStatus.DONE]: styles.btnDoneActive,
    [TeacherDayLessonStatus.NO_SHOW]: styles.btnNoShowActive,
    [TeacherDayLessonStatus.RESCHEDULED]: styles.btnRescheduledActive,
};

export function TeacherDayLessonCard({ lesson, onStatusChange }: TeacherDayLessonCardProps) {
    const status = lesson.status;
    const cardClass = status != null ? STATUS_CARD_CLASS[status] : '';
    const price = getDayLessonPrice(lesson);
    const comment = getDayLessonComment(lesson);

    return (
        <div className={`${styles.card} ${cardClass}`}>
            <div className={styles.top}>
                <div className={styles.time}>{lesson.time}</div>
                <div className={styles.avatar}>{getInitials(lesson.studentName)}</div>
                <div className={styles.info}>
                    <div className={styles.name}>{lesson.studentName}</div>
                    <div className={styles.meta}>
                        {lesson.courseName} · {lesson.level} · {lesson.durationMinutes} мин
                    </div>
                </div>
                <div className={styles.price}>{formatDayLessonPrice(price)}</div>
            </div>
            <div className={styles.toggle}>
                {Object.values(TeacherDayLessonStatus).map((btnStatus) => {
                    const meta = TEACHER_DAY_LESSON_STATUS_META[btnStatus];
                    const isActive = btnStatus === status;
                    return (
                        <button
                            key={btnStatus}
                            type="button"
                            className={`${styles.btn} ${isActive ? STATUS_BTN_ACTIVE_CLASS[btnStatus] : ''}`}
                            onClick={() => onStatusChange(lesson.id, btnStatus)}
                        >
                            <span className={styles.icon}>{meta.icon}</span>
                            <span>{meta.label}</span>
                        </button>
                    );
                })}
            </div>
            {comment && <div className={styles.comment}>{comment}</div>}
        </div>
    );
}
