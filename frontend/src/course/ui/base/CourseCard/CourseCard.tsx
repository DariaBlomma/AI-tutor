import { Link } from '@tanstack/react-router';

import { BaseIconButton } from '@/shared/ui-kit/BaseIconButton/BaseIconButton.tsx';
import { IconPencil, IconTrash } from '@/shared/icons';
import type { CourseCardProps } from '@/course/types';

import styles from './CourseCard.module.scss';

// Карточка курса в каталоге: название и счётчик уроков. Фон карточки — обёртка-див,
// ссылка на курс растянута внутри неё; кнопки владельца (редактировать/удалить, общая
// BaseIconButton) лежат в углу поверх фона и не гасят переход: клик мимо кнопок ведёт
// на страницу курса.
export function CourseCard({ course, canManage = false, onEdit, onDelete }: CourseCardProps) {
    return (
        <div className={styles.card}>
            <Link to="/courses/$courseId" params={{ courseId: String(course.id) }} className={styles.cardLink}>
                <div className={styles.title}>{course.name}</div>
                <div className={styles.meta}>{course.lessons.length} уроков</div>
            </Link>
            {canManage && (
                <div className={styles.actions}>
                    <BaseIconButton label={`Редактировать курс ${course.name}`} onClick={() => onEdit?.()}>
                        <IconPencil width={12} height={12} />
                    </BaseIconButton>
                    <BaseIconButton label={`Удалить курс ${course.name}`} isDanger onClick={() => onDelete?.()}>
                        <IconTrash width={12} height={12} />
                    </BaseIconButton>
                </div>
            )}
        </div>
    );
}
