import { useCallback, useState } from 'react';
import { extractErrorMessage } from '@/core/api/utils/errors.ts';
import { TasksBankService } from '@/task/services';
import { buildTaskPayload, isFormValid, validateTaskForm } from '@/task/utils';
import type { CreateTaskFormState, TaskExamContext, UseTaskSubmitResult } from '@/task/types';

// Отправка POST /api/tasks: сначала локальная валидация (зеркалит бэка),
// затем запрос; текст 400 от валидатора контента показываем как есть.
export function useCreateTask(onSuccess: () => void): UseTaskSubmitResult {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const submit = useCallback(
        async (form: CreateTaskFormState, exam: TaskExamContext): Promise<boolean> => {
            const errors = validateTaskForm(form, exam);
            if (!isFormValid(errors, form.grammarTypeIds.length > 0)) {
                setError('Проверьте выделенные поля — форма заполнена не полностью.');
                return false;
            }

            try {
                setIsSubmitting(true);
                setError(null);
                await TasksBankService.createTask(buildTaskPayload(form, exam));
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
