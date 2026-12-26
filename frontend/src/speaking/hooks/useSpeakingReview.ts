import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SpeakingReviewService } from '@/speaking/services';
import { isTranscriptionInProgress } from '@/speaking/utils';
import { extractErrorMessage } from '@/core/api/utils/errors.ts';
import type { SpeakingReviewFormDto, SpeakingReviewSaveRequest } from '@/speaking/types';

// Пока расшифровка идёт, форма проверки опрашивается — черновик появится без перезагрузки страницы.
const TRANSCRIPTION_POLL_MS = 3000;

/** Форма проверки устной работы: загрузка данных (GET), сохранение (PUT) и повтор расшифровки (POST). */
export function useSpeakingReview(workId: number) {
    const queryClient = useQueryClient();
    const queryKey = useMemo(() => ['speaking-review', String(workId)], [workId]);

    const query = useQuery({
        queryKey,
        queryFn: () => SpeakingReviewService.getReviewForm(workId),
        enabled: !!workId,
        staleTime: 0,
        retry: false,
        refetchInterval: (activeQuery) =>
            isTranscriptionInProgress(activeQuery.state.data?.transcription) ? TRANSCRIPTION_POLL_MS : false,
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

    // Повтор после сбоя: бэк ставит задачу заново, её ход приходит с опросом формы.
    const retryTranscriptionMutation = useMutation({
        mutationFn: () => SpeakingReviewService.retryTranscription(workId),
        onSuccess: (transcription) => {
            queryClient.setQueryData<SpeakingReviewFormDto>(queryKey, (form) =>
                form ? { ...form, transcription } : form,
            );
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
        retryTranscription: retryTranscriptionMutation.mutateAsync,
        isRetryingTranscription: retryTranscriptionMutation.isPending,
        retryTranscriptionError: retryTranscriptionMutation.error
            ? extractErrorMessage(retryTranscriptionMutation.error)
            : null,
    };
}
