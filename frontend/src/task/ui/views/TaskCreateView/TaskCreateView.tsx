import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { TaskForm } from '@/task/ui/widgets/TaskForm/TaskForm.tsx';
import { useCreateTask } from '@/task/hooks';
import { createEmptyTaskForm } from '@/task/utils';
import type { CreateTaskFormState, TaskExamContext } from '@/task/types';
import styles from './TaskCreateView.module.scss';

// Экран «Создание задания»: сначала выбирается экзамен/механика (обычное задание — тип пункта),
// форма собирает TaskCreateRequest и отправляет POST /api/tasks.
// Тело формы вынесено в общий виджет TaskForm (тот же используется при редактировании).
export function TaskCreateView() {
    const navigate = useNavigate();

    // initial стабилен (создаётся один раз при mount): TaskForm инициализирует им своё состояние.
    const [initial] = useState(createEmptyTaskForm);

    const goBackToBank = useCallback(() => {
        void navigate({ to: '/tasks-bank' });
    }, [navigate]);

    const { submit, isSubmitting, error } = useCreateTask(goBackToBank);

    const handleSubmit = useMemo(
        () => (form: CreateTaskFormState, exam: TaskExamContext) => {
            void submit(form, exam);
        },
        [submit],
    );

    return (
        <div className={styles.page}>
            <a className={styles.backLink} onClick={() => void goBackToBank()}>
                ← Назад в банк
            </a>

            <div className={styles.header}>
                <h1>Новое задание</h1>
                <p>Выберите экзамен и механику — от них зависит набор полей формы.</p>
            </div>

            <TaskForm
                initial={initial}
                submitLabel="Сохранить задание"
                submittingLabel="Сохранение…"
                isSubmitting={isSubmitting}
                serverError={error}
                onSubmit={handleSubmit}
                onCancel={goBackToBank}
            />
        </div>
    );
}
