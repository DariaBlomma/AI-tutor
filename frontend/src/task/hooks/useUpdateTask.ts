import { useCallback, useState } from 'react';
import { extractErrorMessage } from '@/core/api/utils/errors.ts';
import { TasksBankService } from '@/task/services';
import { buildTaskPayload, isFormValid, validateTaskForm } from '@/task/utils';
import type { CreateTaskFormState, TaskExamContext, UseTaskUpdateSubmitResult } from '@/task/types';

/**
 * PUT /api/tasks/{id}: та же форма и валидация, что при создании; payload собирается
 * тем же buildTaskPayload (TaskUpdateRequest зеркалит TaskCreateRequest).
 * id передаётся в момент отправки — экран редактирования грузит карточку асинхронно.
 */
export function useUpdateTask(onSuccess: () => void): UseTaskUpdateSubmitResult {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const submit = useCallback(
        async (id: number, form: CreateTaskFormState, exam: TaskExamContext): Promise<boolean> => {
            const errors = validateTaskForm(form, exam);
            if (!isFormValid(errors, form.grammarTypeIds.length > 0)) {
                setError('Проверьте выделенные поля — форма заполнена не полностью.');
                return false;
            }

            try {
                setIsSubmitting(true);
                setError(null);
                await TasksBankService.updateTask(id, buildTaskPayload(form, exam));
                onSuccess();
                return true;
            } catch (e) {
                setError(extractErrorMessage(e as Error));
                return false;
            } finally {
                setIsSubmitting(false);
            }
        },
        [onSuccess],
    );

    return { submit, isSubmitting, error };
}
