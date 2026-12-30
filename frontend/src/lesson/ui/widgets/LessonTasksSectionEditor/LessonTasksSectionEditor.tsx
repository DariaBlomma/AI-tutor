import { useEffect, useState } from 'react';

import { TasksBankService } from '@/task/services/TasksBankService.ts';
import { BaseInputText } from '@/shared/ui-kit/BaseInputText/BaseInputText.tsx';
import { BaseSelectMulti } from '@/shared/ui-kit/BaseSelectMulti/BaseSelectMulti.tsx';
import { Loader } from '@/shared/ui-kit/Loader/Loader.tsx';
import type { LessonTasksSectionEditorProps } from '@/lesson/types';
import type { TaskSummary } from '@/task/types';

import styles from './LessonTasksSectionEditor.module.scss';

const PAGE_SIZE = 50;

// Редактор секции «Задания из банка»: поиск по банку (GET /tasks?search=) и мульти-выбор
// id заданий текущей БД (дев/прод различие id исчезает — урок собирается в каждом окружении).
export function LessonTasksSectionEditor({ section, onChange }: LessonTasksSectionEditorProps) {
    const [search, setSearch] = useState('');
    const [tasks, setTasks] = useState<TaskSummary[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        let cancelled = false;
        setIsLoading(true);
        TasksBankService.getTasks({ search: search.trim() === '' ? undefined : search, size: PAGE_SIZE })
            .then((page) => {
                if (!cancelled) {
                    setTasks(page.content);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setTasks([]);
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setIsLoading(false);
                }
            });
        return () => {
            cancelled = true;
        };
    }, [search]);

    const taskLabel = (task: TaskSummary): string => `${task.publicId} — ${task.name ?? task.previewText ?? 'Без названия'}`;
    const selectedTasks = tasks.filter((task) => section.taskIds.includes(task.id));
    // Выбранные, которых нет в текущем списке (чипы не должны пропасть при поиске).
    const knownIds = new Set(tasks.map((task) => task.id));
    const extraLabels = new Map(section.taskIds
        .filter((id) => !knownIds.has(id))
        .map((id) => [String(id), `Задание id=${id}`]));

    return (
        <div className={styles.list}>
            <BaseInputText
                label="Поиск в банке заданий"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Начните вводить название или публичный id…"
            />
            {isLoading && <Loader />}
            <BaseSelectMulti
                label="Задания урока"
                options={[
                    ...tasks.map((task) => ({ value: String(task.id), label: taskLabel(task) })),
                    ...[...extraLabels].map(([value, label]) => ({ value, label })),
                ]}
                value={section.taskIds.map(String)}
                onChange={(ids) => onChange({ ...section, taskIds: ids.map(Number) })}
                placeholder="Выберите задания"
                maxVisibleChips={3}
            />
            {selectedTasks.length === 0 && section.taskIds.length === 0 && !isLoading && (
                <p className={styles.hint}>Найдите задания в банке и добавьте их в урок.</p>
            )}
        </div>
    );
}
