import { useQueries } from '@tanstack/react-query';

import { AuthService } from '@/auth/services/AuthService.ts';
import { TasksBankService } from '@/task/services/TasksBankService.ts';
import type { TaskResponseDto, TaskSummary } from '@/task/types';

export interface UseLessonTasksResult {
    /** Задания урока (полные карточки) или null, пока грузятся / нет доступа. */
    tasks: TaskSummary[] | null;
    /** Идёт загрузка (только у учителя; ученику банк недоступен). */
    isLoading: boolean;
}

/** Загрузка заданий урока по числовым id. Банк доступен только учителю, поэтому
 *  у ученика запросы не отправляются (enabled: false). Ключи запросов совпадают
 *  с LessonTaskCards — React Query дедуплицирует их, сеть не дублируется. */
export function useLessonTasks(taskIds: number[]): UseLessonTasksResult {
    const isTeacher = AuthService.hasTeacherAccess();

    const queries = useQueries({
        queries: taskIds.map((id) => ({
            queryKey: ['task', 'by-id', id] as const,
            queryFn: () => TasksBankService.getTaskById(id),
            staleTime: 0,
            retry: false,
            enabled: isTeacher,
        })),
    });

    const results = queries.map((query) => query.data);
    const allLoaded = results.every((data): data is TaskResponseDto => data != null);
    // TaskSummary требует itemCount — в полном ответе вместо него items[].
    const tasks = allLoaded
        ? results.map((data) => ({ ...data, itemCount: data.items.length }))
        : null;

    return {
        tasks,
        isLoading: isTeacher && queries.some((query) => query.isPending),
    };
}
