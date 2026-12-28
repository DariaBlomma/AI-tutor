import { useState } from 'react';

import { AuthService } from '@/auth/services/AuthService.ts';
import { TaskAssignPopup } from '@/task/ui/widgets/TaskAssignPopup/TaskAssignPopup.tsx';
import { useLessonTasks } from '@/lesson/hooks';
import type { LessonAssignButtonProps } from '@/lesson/types';

import styles from './LessonAssignButton.module.scss';

// Кнопка «Assign all tasks» (текст на английском — в английских уроках нет русского UI) —
// видна только учителю, вверху урока. Открывает
// существующий попап назначения со всеми заданиями урока (ученики, дедлайн, вариант).
// Ученику банк и попап недоступны, поэтому кнопка для него не рендерится.
export function LessonAssignButton({ taskIds }: LessonAssignButtonProps) {
    const [isPopupOpen, setPopupOpen] = useState(false);
    const { tasks, isLoading } = useLessonTasks(taskIds);

    if (!AuthService.hasTeacherAccess()) {
        return null;
    }

    const assignTargets = (tasks ?? []).map((task) => ({ id: task.id, name: task.name }));

    return (
        <div className={styles.row}>
            <button
                type="button"
                className={styles.button}
                disabled={isLoading || assignTargets.length === 0}
                onClick={() => setPopupOpen(true)}
            >
                Assign all tasks
            </button>
            {isPopupOpen && (
                <TaskAssignPopup
                    open
                    onClose={() => setPopupOpen(false)}
                    tasks={assignTargets}
                />
            )}
        </div>
    );
}
