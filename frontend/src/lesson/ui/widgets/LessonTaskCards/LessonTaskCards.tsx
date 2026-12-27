import { AuthService } from '@/auth/services/AuthService.ts';
import { TaskCard } from '@/task/ui/views/TasksBankView/TaskCard.tsx';
import { useLessonTasks } from '@/lesson/hooks';
import type { LessonTaskCardsProps } from '@/lesson/types';

import styles from './LessonTaskCards.module.scss';

// Ряд карточек заданий банка в уроке. Управляющие пропсы карточки не передаются —
// в уроке карточка только на чтение (без чекбокса, карандаша и удаления).
// Ученику банк недоступен (GET /tasks/{id} — только учителю): вместо карточек заглушки,
// после назначения учителем ученик увидит карточки своих работ (этап 2 плана).
export function LessonTaskCards({ taskIds }: LessonTaskCardsProps) {
    const isTeacher = AuthService.hasTeacherAccess();
    const { tasks, isLoading } = useLessonTasks(taskIds);

    return (
        <div className={styles.row}>
            {taskIds.map((taskId) => {
                const key = `task-${taskId}`;
                if (isTeacher) {
                    const task = tasks?.find((item) => item.id === taskId) ?? null;
                    if (!task) {
                        return (
                            <div key={key} className={styles.placeholder}>
                                <span className={styles.placeholderText}>
                                    {isLoading ? 'Загрузка задания…' : 'Задание не найдено'}
                                </span>
                            </div>
                        );
                    }
                    // В уроке карточка учителя — как в банке, бейдж «скольким назначено» виден.
                    // Ученику TaskCard не рендерится вовсе (см. ветку ниже).
                    return <TaskCard key={key} task={task} />;
                }
                return (
                    <div key={key} className={styles.placeholder}>
                        <span className={styles.placeholderText}>
                            Задание доступно после назначения учителем
                        </span>
                        {/* Кнопка «Пройти» — для ученика. Активность зависит от наличия
                            назначенной работы (этап 2 плана); пока неактивна. */}
                        <button type="button" className={styles.goButton} disabled>
                            Пройти
                        </button>
                    </div>
                );
            })}
        </div>
    );
}
