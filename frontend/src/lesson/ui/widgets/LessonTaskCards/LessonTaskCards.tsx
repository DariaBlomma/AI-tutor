import { useQueries } from '@tanstack/react-query';

import { AuthService } from '@/auth/services/AuthService.ts';
import { TasksBankService } from '@/task/services/TasksBankService.ts';
import { TaskCard } from '@/task/ui/views/TasksBankView/TaskCard.tsx';
import type { TaskSummary } from '@/task/types';

import type { LessonTaskCardsProps } from '@/lesson/types';

import styles from './LessonTaskCards.module.scss';

// Ряд карточек заданий банка в уроке. Управляющие пропсы карточки не передаются —
// в уроке карточка только на чтение (без чекбокса, карандаша и удаления).
// Ученику банк недоступен (GET /tasks/{id} — только учителю): вместо карточек заглушки,
// после назначения учителем ученик увидит карточки своих работ (этап 2 плана).
export function LessonTaskCards({ taskIds }: LessonTaskCardsProps) {
    const isTeacher = AuthService.hasTeacherAccess();

    const queries = useQueries({
        queries: taskIds.map((id) => ({
            queryKey: ['task', 'by-id', id],
            queryFn: () => TasksBankService.getTaskById(id),
            staleTime: 0,
            retry: false,
            enabled: isTeacher,
        })),
    });

    return (
        <div className={styles.row}>
            {queries.map((query, index) => {
                const key = `task-${taskIds[index]}`;
                if (isTeacher && query.data) {
                    // TaskSummary требует itemCount — в полном ответе вместо него items[].
                    const task: TaskSummary = { ...query.data, itemCount: query.data.items.length };
                    return <TaskCard key={key} task={task} />;
                }
                return (
                    <div key={key} className={styles.placeholder}>
                        <span className={styles.placeholderText}>
                            {isTeacher ? (query.isPending ? 'Загрузка задания…' : 'Задание не найдено') : 'Задание доступно после назначения учителем'}
                        </span>
                        {/* Кнопка «Пройти» — для ученика. Активность зависит от наличия
                            назначенной работы (этап 2 плана); пока вёрстка — неактивна. */}
                        {!isTeacher && (
                            <button type="button" className={styles.goButton} disabled>
                                Пройти
                            </button>
                        )}
                    </div>
                );
            })}
        </div>
    );
}
