import { AuthService } from '@/auth/services/AuthService.ts';
import { TaskCard } from '@/task/ui/views/TasksBankView/TaskCard.tsx';
import { ReportsAssignmentItem } from '@/reports/ui/base/ReportsAssignmentItem/ReportsAssignmentItem.tsx';
import { mapToStudentWorkCard } from '@/student/utils';
import { useLessonStudentWorks, useLessonTasks } from '@/lesson/hooks';
import type { LessonTaskCardsProps } from '@/lesson/types';

import styles from './LessonTaskCards.module.scss';

// Ряд карточек заданий банка в уроке по ролям (тексты UI — на английском: в английских
// уроках нет русского UI):
// - учитель: карточка банка TaskCard (только чтение), бейдж «скольким назначено» виден;
// - ученик: карточка ДЗ ReportsAssignmentItem по его работе — клик ведёт на выполнение
//   или отчёт, как в разделе «Мои задания»; бейджа назначений у карточки нет по умолчанию.
// Работы ученика грузятся фильтром GET /student/work?taskIds=… (бэк, этап 1 плана);
// без работы — заглушка с неактивной кнопкой «Start».
export function LessonTaskCards({ taskIds, lessonId }: LessonTaskCardsProps) {
    const isTeacher = AuthService.hasTeacherAccess();
    const { tasks, isLoading: isLoadingTasks } = useLessonTasks(taskIds);
    const { works, isLoading: isLoadingWorks } = useLessonStudentWorks(taskIds);

    // Прогресс «N из M» — только когда он приходит с бэком (totalItems известен).
    const renderProgress = (totalItems: number | null | undefined, completedItems: number | null | undefined): string | undefined => {
        if (totalItems == null || totalItems === 0) {
            return undefined;
        }
        return `Solved: ${completedItems ?? 0} of ${totalItems}`;
    };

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
                                    {isLoadingTasks ? 'Loading task…' : 'Task not found'}
                                </span>
                            </div>
                        );
                    }
                    // В уроке карточка учителя — как в банке, бейдж «скольким назначено» виден.
                    // Ученику TaskCard не рендерится вовсе (см. ветку ниже).
                    return <TaskCard key={key} task={task} />;
                }
                const work = works?.find((item) => item.taskId === taskId) ?? null;
                if (!work) {
                    return (
                        <div key={key} className={styles.placeholder}>
                            <span className={styles.placeholderText}>
                                {isLoadingWorks ? 'Loading…' : 'Available after the teacher assigns this task'}
                            </span>
                            {/* Активность кнопки придёт вместе с работой; без неё «Start» неактивна. */}
                            <button type="button" className={styles.goButton} disabled>
                                Start
                            </button>
                        </div>
                    );
                }
                // Карточка как в разделе ДЗ (маппер ReportsAssignmentResponse → StudentWorkCard общий);
                // returnTo — возврат «к уроку» после решения (параметр ?from=).
                return (
                    <ReportsAssignmentItem
                        key={key}
                        card={mapToStudentWorkCard(work)}
                        showProgress={renderProgress(work.totalItems, work.completedItems)}
                        returnTo={lessonId}
                    />
                );
            })}
        </div>
    );
}
