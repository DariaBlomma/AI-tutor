import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { StudentWorkService } from '@/student/services/StudentWorkService';
import { extractErrorMessage } from '@/core/api/utils/errors';
import { isManualReviewMechanic } from '@/task/utils/examFormat';
import type { StudentWorkDetailResponse } from '@/student/types/work';

export interface FeedbackState {
    correct: boolean;
    attemptsCount: number;
    hint: string | null;
    allItemsSolved: boolean;
}

export interface PreviousAnswer {
    attempt: number;
    value: string;
    correct: boolean;
}

export type ItemResult = 'correct' | 'incorrect' | null;

export interface UseWorkExecutionResult {
    workDetail: StudentWorkDetailResponse | null;
    isLoading: boolean;
    isError: boolean;
    error: string | null;
    currentItemIndex: number;
    currentItem: StudentWorkDetailResponse['items'][number] | null;
    totalItems: number;
    solvedItems: number;
    elapsedSeconds: number;
    previousAnswers: PreviousAnswer[];
    itemResults: ItemResult[];
    remainingAttempts: number;
    answer: string;
    setAnswer: (value: string) => void;
    feedback: FeedbackState | null;
    startWork: () => Promise<void>;
    submitAnswer: () => Promise<void>;
    /** Сдача ответа по всему matching-заданию одной строкой пар «1A 2B …» (один шаг). */
    submitMatchingAnswer: () => Promise<void>;
    nextItem: () => void;
    completeWork: () => Promise<void>;
    /** Сдача устной работы на проверку (→ PENDING_REVIEW); только устные механики. */
    submitForReview: () => Promise<void>;
    isSubmitting: boolean;
    /** Идёт сдача устной работы на проверку. */
    isSubmittingForReview: boolean;
    /** Ошибка последней сдачи устной работы на проверку (например 409 «уже сдана»). */
    submitForReviewError: string | null;
    isCompleting: boolean;
    isExpired: boolean;
    retryComplete: () => void;
}

const MAX_ATTEMPTS = 3;

/** Проверяет, является ли ошибка признаком истечения срока (EXPIRED). */
function isExpiredError(error: unknown): boolean {
    const msg = extractErrorMessage(error as Error | null) ?? '';
    return msg.includes('EXPIRED') || msg.includes('истёк') || msg.includes('Срок');
}

export function useWorkExecution(workId: number): UseWorkExecutionResult {
    const queryClient = useQueryClient();
    const queryKey = useMemo(() => ['student', 'work', workId], [workId]);

    const { data: workDetail, isLoading, isError, error } = useQuery({
        queryKey,
        queryFn: () => StudentWorkService.getWorkDetail(workId),
        staleTime: 0,
        retry: false,
    });

    const totalItems = workDetail?.items.length ?? 0;

    // Matching — исключение: всё задание всегда один шаг (ученик вводит весь ответ одним
    // вводом на одном экране). Единица его прогресса — пары ключа ответа (утверждения
    // с эталоном); «лишние» утверждения (без пары) не участвуют вообще.
    const isMatching = workDetail?.mechanic === 'MATCHING';
    const progressUnits = useMemo(() => {
        if (!workDetail) return [];
        return workDetail.progress.filter((_, index) => workDetail.items[index]?.hasAnswerKey !== false);
    }, [workDetail]);
    // Для matching «Всего» — пары (один шаг закрывает их все); иначе — все пункты.
    const progressTotal = isMatching ? progressUnits.length : totalItems;

    const currentItemIndex = useMemo(() => {
        if (!workDetail) return 0;
        const index = workDetail.progress.findIndex(
            (p) => p.status !== 'SOLVED' && p.status !== 'FAILED',
        );
        return index === -1 ? workDetail.progress.length : index;
    }, [workDetail]);

    const currentItem = workDetail?.items[currentItemIndex] ?? null;
    const currentProgress = workDetail?.progress[currentItemIndex];

    // «Выполнено» = закрытые единицы (SOLVED + FAILED): пусть и с ошибками, но сделано.
    const solvedItems = useMemo(() => {
        return progressUnits.filter((p) => p.status === 'SOLVED' || p.status === 'FAILED').length;
    }, [progressUnits]);

    const [sessionAttempts, setSessionAttempts] = useState<PreviousAnswer[]>([]);

    const previousAnswers = useMemo<PreviousAnswer[]>(() => {
        if (sessionAttempts.length > 0) {
            return sessionAttempts;
        }
        if (currentProgress && currentProgress.answerAttempts > 0 && currentProgress.lastAnswer) {
            return [
                {
                    attempt: currentProgress.answerAttempts,
                    value: currentProgress.lastAnswer,
                    correct: false,
                },
            ];
        }
        return [];
    }, [sessionAttempts, currentProgress]);

    const remainingAttempts = useMemo(() => {
        if (!currentProgress) return MAX_ATTEMPTS;
        return Math.max(0, MAX_ATTEMPTS - currentProgress.answerAttempts);
    }, [currentProgress]);

    const itemResults = useMemo<ItemResult[]>(() => {
        if (!workDetail) return [];
        return workDetail.progress.map((p) => {
            if (p.status === 'SOLVED') return 'correct';
            if (p.status === 'FAILED') return 'incorrect';
            return null;
        });
    }, [workDetail]);

    const [answer, setAnswer] = useState('');
    const [lastFeedback, setLastFeedback] = useState<FeedbackState | null>(null);
    const [isExpired, setIsExpired] = useState(false);

    // Сброс локальных состояний при переходе к новому вопросу
    useEffect(() => {
        setAnswer('');
        setLastFeedback(null);
        setSessionAttempts([]);
    }, [currentItemIndex]);

    const [elapsedSeconds, setElapsedSeconds] = useState(0);
    useEffect(() => {
        if (!workDetail?.startedAt) return;
        const start = new Date(workDetail.startedAt).getTime();
        setElapsedSeconds(Math.floor((Date.now() - start) / 1000));
        const interval = setInterval(() => {
            setElapsedSeconds(Math.floor((Date.now() - start) / 1000));
        }, 1000);
        return () => clearInterval(interval);
    }, [workDetail?.startedAt]);

    const startMutation = useMutation({
        mutationFn: () => StudentWorkService.startWork(workId),
        onSuccess: () => queryClient.invalidateQueries({ queryKey }),
    });

    const startWork = useCallback(async () => {
        if (workDetail?.startedAt) return;
        if (!startMutation.isPending && !startMutation.data) {
            await startMutation.mutateAsync();
        }
    }, [workDetail?.startedAt, startMutation]);

    const submitMutation = useMutation({
        mutationFn: ({ itemId, answerText }: { itemId: number; answerText: string }) => {
            return StudentWorkService.submitAnswer(workId, itemId, { answer: answerText });
        },
        onSuccess: (response, variables) => {
            setLastFeedback({
                correct: response.correct,
                attemptsCount: response.attemptsCount,
                hint: response.hint ?? null,
                allItemsSolved: response.allItemsSolved,
            });

            setSessionAttempts((prev) => [
                ...prev,
                {
                    attempt: response.attemptsCount,
                    value: variables.answerText,
                    correct: response.correct,
                },
            ]);

            queryClient.invalidateQueries({ queryKey });
        },
        onError: (err) => {
            if (isExpiredError(err)) {
                setIsExpired(true);
            }
        },
    });

    const submitAnswer = useCallback(async () => {
        if (!answer.trim() || !currentItem) return;
        await submitMutation.mutateAsync({ itemId: currentItem.id, answerText: answer.trim() });
    }, [answer, currentItem, submitMutation]);

    // Matching: всё задание сдаётся одной строкой пар «1A 2B …» — один submit на все пункты.
    const submitMatchingMutation = useMutation({
        mutationFn: (answerText: string) => StudentWorkService.submitMatching(workId, { answer: answerText }),
        onSuccess: (response, answerText) => {
            setLastFeedback({
                correct: response.correct,
                attemptsCount: response.attemptsCount,
                hint: null,
                allItemsSolved: response.allItemsSolved,
            });

            setSessionAttempts((prev) => [
                ...prev,
                {
                    attempt: response.attemptsCount,
                    value: answerText,
                    correct: response.correct,
                },
            ]);

            queryClient.invalidateQueries({ queryKey });
        },
        onError: (err) => {
            if (isExpiredError(err)) {
                setIsExpired(true);
            }
        },
    });

    const submitMatchingAnswer = useCallback(async () => {
        if (!answer.trim()) return;
        await submitMatchingMutation.mutateAsync(answer.trim());
    }, [answer, submitMatchingMutation]);

    const nextItem = useCallback(() => {
        queryClient.invalidateQueries({ queryKey });
    }, [queryClient, queryKey]);

    // Ref гарантирует однократный запуск завершения
    const completionStartedRef = useRef(false);

    // Определяем ДО useEffect завершения: matching — один шаг, завершаем по закрытию всех пар.
    // Устная работа завершается проверкой учителя (SpeakingReviewService), а не кнопкой «Завершить»:
    // авто-комплит для неё не запускаем (у интервью пунктов нет — иначе сработал бы сразу).
    const isSpeakingWork = workDetail?.mechanic ? isManualReviewMechanic(workDetail.mechanic) : false;
    const allItemsSolved = isSpeakingWork
        ? false
        : isMatching
        ? progressUnits.length > 0 && solvedItems >= progressUnits.length
        : currentItemIndex === totalItems;

    const completeMutation = useMutation({
        mutationFn: () => StudentWorkService.completeWork(workId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey });
            queryClient.invalidateQueries({ queryKey: ['student', 'dashboard'] });
            queryClient.invalidateQueries({ queryKey: ['student', 'work', workId, 'report'] });
        },
        onError: (err) => {
            if (isExpiredError(err)) {
                setIsExpired(true);
            }
            // Авто-повтор не запускаем: при ошибке (например 409) иначе получится бесконечный
            // шквал запросов. Повтор — кнопкой «Попробовать снова» (retryComplete).
        },
    });

    const completeWork = useCallback(async () => {
        await completeMutation.mutateAsync();
    }, [completeMutation]);

    // Определяем ДО useEffect завершения
    const isCompleting = completeMutation.isPending;

    const retryComplete = useCallback(() => {
        completionStartedRef.current = false;
    }, []);

    // Сдача устной работы на проверку (аудио ученик записывает вне сайта): статус PENDING_REVIEW.
    // Ошибка (например 409 «уже сдана») показывается на экране устной работы, без авто-повтора.
    const submitForReviewMutation = useMutation({
        mutationFn: () => StudentWorkService.submitForReview(workId),
        onSuccess: () => queryClient.invalidateQueries({ queryKey }),
    });

    const submitForReview = useCallback(async () => {
        await submitForReviewMutation.mutateAsync();
    }, [submitForReviewMutation]);

    // Автоматическое завершение: только вызываем мутацию, навигация — в компоненте
    useEffect(() => {
        if (allItemsSolved && !completionStartedRef.current && !isLoading && !isCompleting) {
            completionStartedRef.current = true;
            completeWork();
        }
    }, [allItemsSolved, isLoading, isCompleting, completeWork]);

    return {
        workDetail: workDetail ?? null,
        isLoading,
        isError,
        error: error ? extractErrorMessage(error) : null,
        currentItemIndex,
        currentItem,
        totalItems: progressTotal,
        solvedItems,
        elapsedSeconds,
        previousAnswers,
        itemResults,
        remainingAttempts,
        answer,
        setAnswer,
        feedback: lastFeedback,
        startWork,
        submitAnswer,
        submitMatchingAnswer,
        nextItem,
        completeWork,
        submitForReview,
        isSubmitting: submitMutation.isPending || submitMatchingMutation.isPending,
        isSubmittingForReview: submitForReviewMutation.isPending,
        submitForReviewError: submitForReviewMutation.error
            ? extractErrorMessage(submitForReviewMutation.error)
            : null,
        isCompleting,
        isExpired,
        retryComplete,
    };
}