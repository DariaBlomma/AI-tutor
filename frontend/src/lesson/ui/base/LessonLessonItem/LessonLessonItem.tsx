import { useState } from 'react';
import { Link, useNavigate, useRouter } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { LessonService } from '@/lesson/services';
import { BaseIconButton } from '@/shared/ui-kit/BaseIconButton/BaseIconButton.tsx';
import { BaseConfirmModal } from '@/shared/ui-kit/BaseConfirmModal/BaseConfirmModal.tsx';
import { IconPencil, IconTrash } from '@/shared/icons';
import type { LessonLessonItemProps } from '@/lesson/types';

import styles from './LessonLessonItem.module.scss';

// Строка урока: название-ссылка и чипы уровней/тем/типов. Владельцу курса и админу —
// иконки «редактировать» (страница конструктора /lesson-editor/$slug) и «удалить»
// (BaseConfirmModal -> DELETE /teacher/lessons/{id}, мягкое удаление на бэке).
export function LessonLessonItem({ lesson }: LessonLessonItemProps) {
    const navigate = useNavigate();
    const router = useRouter();
    const isTeacher = AuthService.hasTeacherAccess();
    const canManage = isTeacher && AuthService.canManageResource(lesson.teacherId);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const chips = [
        ...lesson.levels,
        ...lesson.topics.map((topic) => topic.name),
        ...lesson.taskTypes.map((type) => type.name),
    ];

    const handleDelete = async () => {
        setIsDeleting(true);
        setError(null);
        try {
            await LessonService.deleteLesson(lesson.id);
            setIsConfirmOpen(false);
            // Перезагрузка каталога курса: строка урока уходит из списка.
            await router.invalidate();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Не удалось удалить урок.');
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <section className={styles.item}>
            <div className={styles.body}>
                <Link to="/lessons/$lessonId" params={{ lessonId: lesson.slug }} className={styles.link}>
                    {lesson.title}
                </Link>
                {chips.length > 0 && (
                    <div className={styles.chips}>
                        {chips.map((chip) => (
                            <span key={chip} className={styles.chip}>{chip}</span>
                        ))}
                    </div>
                )}
                {error && <div className={styles.error}>{error}</div>}
            </div>
            {canManage && (
                <div className={styles.actions}>
                    <BaseIconButton
                        label={`Редактировать урок ${lesson.title}`}
                        onClick={() => navigate({ to: '/lesson-editor/$lessonId', params: { lessonId: lesson.slug } })}
                    >
                        <IconPencil width={16} height={16} />
                    </BaseIconButton>
                    <BaseIconButton
                        label={`Удалить урок ${lesson.title}`}
                        isDanger
                        onClick={() => setIsConfirmOpen(true)}
                    >
                        <IconTrash width={16} height={16} />
                    </BaseIconButton>
                </div>
            )}
            <BaseConfirmModal
                open={isConfirmOpen}
                title="Удалить урок"
                text={`Удалить урок «${lesson.title}»? Задания урока останутся в банке и в курсе.`}
                confirmLabel={isDeleting ? 'Удаление…' : 'Удалить'}
                cancelLabel="Отмена"
                onConfirm={handleDelete}
                onCancel={() => setIsConfirmOpen(false)}
            />
        </section>
    );
}
