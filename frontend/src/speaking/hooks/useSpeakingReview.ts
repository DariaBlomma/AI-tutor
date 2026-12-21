import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SpeakingReviewService } from '@/speaking/services';
import { extractErrorMessage } from '@/core/api/utils/errors';
import type { SpeakingReviewFormDto, SpeakingReviewSaveRequest } from '@/speaking/types';

/** Форма проверки устной работы: загрузка данных (GET) и сохранение (PUT). */
export function useSpeakingReview(workId: number) {
    const queryClient = useQueryClient();
    const queryKey = useMemo(() => ['speaking-review', String(workId)], [workId]);

    const query = useQuery({
        queryKey,
        queryFn: () => SpeakingReviewService.getReviewForm(workId),
        enabled: !!workId,
        staleTime: 0,
        retry: false,
    });

    const saveMutation = useMutation({
        mutationFn: (payload: SpeakingReviewSaveRequest) => SpeakingReviewService.saveReview(workId, payload),
        onSuccess: (review) => {
            // Форма показывается сразу с сохранённой проверкой (правка разрешена).
            queryClient.setQueryData<SpeakingReviewFormDto>(queryKey, (form) =>
                form ? { ...form, review } : form,
            );
            // Отчёт о работе (вкладка ученика/учителя) обновится при следующем открытии.
            queryClient.invalidateQueries({ queryKey: ['work-report', String(workId)] });
        },
    });

    return {
        form: query.data ?? null,
        isLoading: query.isLoading,
        isError: query.isError,
        error: query.error ? extractErrorMessage(query.error) : null,
        saveReview: saveMutation.mutateAsync,
        isSaving: saveMutation.isPending,
        saveError: saveMutation.error ? extractErrorMessage(saveMutation.error) : null,
        isSaved: saveMutation.isSuccess,
    };
}
