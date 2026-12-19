import { useCallback, useState } from 'react';
import { extractErrorMessage } from '@/core/api/utils/errors';
import { TasksBankService } from '@/task/services/TasksBankService';
import { buildTaskPayload } from '@/task/utils/buildTaskPayload';
import { isFormValid, validateTaskForm } from '@/task/utils/validateTaskForm';
import type { CefrLevel, ExamFormatRules, ExamMechanicDropdownItem, ExamType, TaskMechanic, TaskItemDraft } from '@/task/types';

export interface CreateTaskFormState {
    name: string;
    /** Необязательная инструкция для ученика (tasks.instruction). */
    instruction: string;
    topicIds: number[];
    grammarTypeIds: number[];
    /** Механика задания. Для экзамена — mechanic выбранной экзамен-механики. */
    mechanic: TaskMechanic;
    /** Уровни CEFR (enum CefrLevel), минимум один — серверный фильтр банка заданий. */
    levels: CefrLevel[];
    /** Тип экзамена (enum ExamType: NONE/OGE/EGE). NONE — обычное задание. */
    examType: ExamType;
    /** Экзамен-механика (ACTIVE, совпадает по examType); null для обычного задания. */
    examMechanicId: number | null;
    /** Признак primary-задания: обычное создание — всегда true. */
    isPrimary: boolean;
    /** Родитель дочернего задания; в обычном создании null. */
    parentTaskId: number | null;
    materialTitle: string;
    materialText: string;
    /** URL аудио (tasks.context.audioUrl) — для аудирования (matching). */
    audioUrl: string;
    /**
     * Расшифровка записи (tasks.context.transcript) — обязательна для аудирования, править её можно
     * всегда (блокировка назначенного задания её не касается).
     * HTML из rich-text редактора; у старых данных — чистый текст с \n, он превращается в HTML
     * только если расшифровку правили — лишний раз данные не перезаписываем.
     */
    transcript: string;
    /** Утверждения matching-аудирования — по одному на строку (становятся пунктами data.text). */
    matchingStatements: string;
    /** Ответы matching-аудирования одной строкой пар «цифра+буква» (например 1A 2B 3C). */
    matchingAnswers: string;
    items: TaskItemDraft[];
    /** Курсы, в которые добавляется задание. */
    courseIds: number[];
}

/**
 * Контекст выбранной экзамен-механики для валидации и сборки payload.
 * Резолвится в форме (TaskForm) по examMechanicId из drop-down; null — обычное задание.
 */
export interface TaskExamContext {
    mechanic: ExamMechanicDropdownItem | null;
    rules: ExamFormatRules | null;
}

interface UseTaskSubmitResult {
    submit: (form: CreateTaskFormState, exam: TaskExamContext) => Promise<boolean>;
    isSubmitting: boolean;
    /** Сообщение об ошибке (локальная валидация или ответ бэка). */
    error: string | null;
}

/** Результат useUpdateTask: submit принимает id задания (PUT /api/tasks/{id}). */
interface UseTaskUpdateSubmitResult {
    submit: (id: number, form: CreateTaskFormState, exam: TaskExamContext) => Promise<boolean>;
    isSubmitting: boolean;
    error: string | null;
}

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
