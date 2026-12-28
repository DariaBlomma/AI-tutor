import { Link } from '@tanstack/react-router';

import { IconPencil, IconTrash } from '@/shared/icons';
import type { CourseCardProps } from '@/course/types';

import styles from './CourseCard.module.scss';

// Карточка курса в каталоге: название и счётчик уроков. Фон карточки — обёртка-див,
// ссылка на курс растянута внутри неё; кнопки владельца (редактировать/удалить) лежат
// в углу поверх фона и не гасят переход: клик мимо кнопок ведёт на страницу курса.
export function CourseCard({ course, canManage = false, onEdit, onDelete }: CourseCardProps) {
    return (
        <div className={styles.card}>
            <Link to="/courses/$courseId" params={{ courseId: String(course.id) }} className={styles.cardLink}>
                <div className={styles.title}>{course.name}</div>
                <div className={styles.meta}>{course.lessons.length} уроков</div>
            </Link>
            {canManage && (
                <div className={styles.actions}>
                    <button
                        type="button"
                        className={styles.actionBtn}
                        title="Редактировать"
                        aria-label={`Редактировать курс ${course.name}`}
                        onClick={onEdit}
                    >
                        <IconPencil width={12} height={12} />
                    </button>
                    <button
                        type="button"
                        className={`${styles.actionBtn} ${styles.dangerBtn}`}
                        title="Удалить"
                        aria-label={`Удалить курс ${course.name}`}
                        onClick={onDelete}
                    >
                        <IconTrash width={12} height={12} />
                    </button>
                </div>
            )}
        </div>
    );
}
