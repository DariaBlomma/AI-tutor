import { Link } from '@tanstack/react-router';

import { useNavigate } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { BaseIconButton } from '@/shared/ui-kit/BaseIconButton/BaseIconButton.tsx';
import { IconPencil } from '@/shared/icons';
import type { LessonLessonItemProps } from '@/lesson/types';

import styles from './LessonLessonItem.module.scss';

// Строка урока: название-ссылка и чипы уровней/тем/типов. Учителю — иконочная кнопка
// «редактировать» на страницу конструктора (/lesson-editor/$slug), справа по центру
// строки — как на карточке курса (BaseIconButton). Без логики, кроме проверки роли.
export function LessonLessonItem({ lesson }: LessonLessonItemProps) {
    const navigate = useNavigate();
    const isTeacher = AuthService.hasTeacherAccess();
    const chips = [
        ...lesson.levels,
        ...lesson.topics.map((topic) => topic.name),
        ...lesson.taskTypes.map((type) => type.name),
    ];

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
            </div>
            {isTeacher && (
                <div className={styles.actions}>
                    <BaseIconButton
                        label={`Редактировать урок ${lesson.title}`}
                        onClick={() => navigate({ to: '/lesson-editor/$lessonId', params: { lessonId: lesson.slug } })}
                    >
                        <IconPencil width={16} height={16} />
                    </BaseIconButton>
                </div>
            )}
        </section>
    );
}
