import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { extractErrorMessage } from '@/core/api/utils/errors';
import { DictionaryService } from '@/dictionary/services';
import type { UseDictionaryDeletionResult } from '@/dictionary/types';

/**
 * Физическое удаление словарей (с прогрессом, попытками и статистикой учеников) и обновление
 * списков: инвалидация ключа ['dictionaries'] обновляет список, статистику и просмотр.
 */
export function useDictionaryDeletion(): UseDictionaryDeletionResult {
    const queryClient = useQueryClient();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const run = useCallback(async (action: () => Promise<void>) => {
        setBusy(true);
        setError(null);
        try {
            await action();
            await queryClient.invalidateQueries({ queryKey: ['dictionaries'] });
        } catch (e) {
            setError(extractErrorMessage(e as Error) ?? 'Не удалось удалить словари');
        } finally {
            setBusy(false);
        }
    }, [queryClient]);

    const deleteVocabulary = useCallback((id: number) => run(() => DictionaryService.deleteVocabulary(id)), [run]);
    const deleteByStudent = useCallback(
        (studentId: number) => run(() => DictionaryService.deleteDictionariesByStudent(studentId)),
        [run],
    );
    const deleteByCourse = useCallback(
        (courseId: number) => run(() => DictionaryService.deleteDictionariesByCourse(courseId)),
        [run],
    );

    return { busy, error, clearError: useCallback(() => setError(null), []), deleteVocabulary, deleteByStudent, deleteByCourse };
}
