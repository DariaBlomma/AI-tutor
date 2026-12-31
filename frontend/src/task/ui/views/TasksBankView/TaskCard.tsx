import { Link } from '@tanstack/react-router';
import { IconPencil, IconTrash } from '@/shared/icons';
import { TaskPreviewChips } from '@/task/ui/widgets/TaskPreviewChips/TaskPreviewChips';
import { TaskSourceLine } from '@/task/ui/widgets/TaskSourceLine/TaskSourceLine';
import { StudentAssignmentBadgeContainer } from '@/student/ui/widgets/StudentAssignmentBadgeContainer/StudentAssignmentBadgeContainer.tsx';
import type { TaskSummary } from '@/task/types';
import styles from './TasksBankView.module.scss';

interface TaskCardProps {
    task: TaskSummary;
    // Управляющие пропсы опциональны: банк передаёт их все, другие места (например, уроки)
    // используют карточку только на чтение — без чекбокса и действий владельца.
    /** Чекбокс bulk-выбора (банк заданий, только учителю). */
    selectable?: boolean;
    selected?: boolean;
    /** Действия владельца: карандаш и удаление. */
    canManage?: boolean;
    deleting?: boolean;
    onToggleSelect?: (id: number) => void;
    onDelete?: (task: TaskSummary) => void;
    // Регистрация кнопки «Удалить» этой карточки по id задания — виджет-попап берёт
    // координаты именно этой кнопки как якорь (общий ref на все карточки не подходит:
    // в него последовательно записывалась бы всегда кнопка последней отрендеренной карточки).
    registerDeleteBtn?: (taskId: number) => (el: HTMLButtonElement | null) => void;
    // Map id → name всех курсов учителя для отображения чипов.
    courseMap?: Map<number, string>;
    // Токен для принудительного пересоздания бейджа назначений.
    assignmentsReloadToken?: number;
}

// Карточка задания — отображение + действия владельца (удаление через попап-подтверждение).
// Дизайн: чекбокс слева (только учителю — bulk-выбор); в шапке название (заглушка «Без названия», если пустое)
// и справа сверху publicId как ссылка на детальную страницу; ниже — превью, затем общий ряд чипов
// (грамматические типы → темы → механики → Mixed → курсы), в футере количество позиций жирным.
// Иконка карандаша ведёт на страницу редактирования (роут /tasks-bank/edit/$publicId, общий виджет TaskForm в edit-режиме).
export function TaskCard({
    task,
    selectable = false,
    selected = false,
    canManage = false,
    deleting = false,
    onToggleSelect = () => {},
    onDelete = () => {},
    registerDeleteBtn = () => () => {},
    courseMap = new Map(),
    assignmentsReloadToken,
}: TaskCardProps) {
    return (
        <div className={`${styles.card} ${selected ? styles.cardSelected : ''}`}>
            {selectable && (
                <input
                    type="checkbox"
                    className={styles.checkbox}
                    checked={selected}
                    onChange={() => onToggleSelect(task.id)}
                    aria-label={`Выбрать задание ${task.name ?? task.publicId}`}
                />
            )}


            {/* Левая колонка: название, превью, чипы, футер */}
            <div className={styles.colLeft}>
                <span className={styles.title}>{task.name?.trim() || 'Без названия'}</span>

                {task.previewText && (
                    <ol className={styles.previewList}>
                        {task.previewText.split('\n').map((line, i) => (
                            // Индекс стабильный (строки превью не меняются на месте) — ключ по номеру строки.
                            <li key={`pv-${i}`} className={styles.previewLine}>
                                <span>{line.replace(/^\d+\.\s*/, '')}</span>
                            </li>
                        ))}
                    </ol>
                )}

                {/* Источник задания — отдельной серой строкой под превью (не чип). */}
                <TaskSourceLine source={task.source} sourceUrl={task.sourceUrl} />

                {/* Чипы задания — общий компонент со страницей просмотра (TaskDetailView). */}
                <TaskPreviewChips
                    levels={task.levels}
                    examType={task.examType}
                    grammarTypes={task.taskTypes}
                    topics={task.topics}
                    mechanic={task.mechanic ?? null}
                    examMechanicName={task.examMechanicName}
                    isMixed={task.isMixed}
                    courseNames={(task.courseIds ?? [])
                        .slice(0, 3)
                        .map((id) => courseMap.get(id))
                        .filter(Boolean) as string[]}
                />

                <div className={styles.footer}>
                    <span className={styles.count}>
                        Позиций: <strong>{task.itemCount}</strong>
                    </span>
                </div>
            </div>

            {/* Правая колонка: publicId + badge + кнопки */}
            <div className={styles.colRight}>
                <Link to="/tasks-bank/$publicId" params={{ publicId: task.publicId }} className={`${styles.publicId} ${styles.publicIdLink}`}>
                    {task.publicId}
                </Link>
                <div className={styles.assignedUsersBadge}>
                    <StudentAssignmentBadgeContainer
                        key={`${task.id}-${assignmentsReloadToken ?? 0}`}
                        taskId={task.id}
                    />
                </div>
                {canManage && (
                    <div className={styles.rightActions}>
                        <Link
                            to="/tasks-bank/edit/$publicId"
                            params={{ publicId: task.publicId }}
                            className={styles.actionBtn}
                            title="Редактировать"
                            aria-label={`Редактировать задание ${task.name ?? task.publicId}`}
                        >
                            <IconPencil width={12} height={12} />
                        </Link>
                        <button
                            ref={registerDeleteBtn(task.id)}
                            type="button"
                            className={`${styles.actionBtn} ${styles.dangerBtn}`}
                            disabled={deleting}
                            title="Удалить"
                            aria-label={`Удалить задание ${task.name ?? task.publicId}`}
                            onClick={() => onDelete(task)}
                        >
                            <IconTrash width={12} height={12} />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
