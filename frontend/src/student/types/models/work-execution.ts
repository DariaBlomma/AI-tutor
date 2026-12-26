import type { RecorderOutput } from '@/shared/types';
import type { StudentWorkDetailResponse } from './work.ts';

/** Итог пункта по прогрессу работы — для навигации по пунктам (null — ещё не отвечен). */
export enum ItemResult {
    CORRECT = 'correct',
    INCORRECT = 'incorrect',
}

/** Результат последней проверки ответа пункта — POST /student/work/{workId}/items/{itemId}/submit. */
export interface FeedbackState {
    correct: boolean;
    attemptsCount: number;
    hint: string | null;
    allItemsSolved: boolean;
}

/** Попытка ответа по текущему пункту: номер, текст и вердикт. */
export interface PreviousAnswer {
    attempt: number;
    value: string;
    correct: boolean;
}

/** Результат useWorkExecution — состояние и действия экрана выполнения работы. */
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
    itemResults: Array<ItemResult | null>;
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
    /** Сдача устной работы на проверку (→ PENDING_REVIEW): с записью ответа или без неё; только устные механики. */
    submitForReview: (recording?: RecorderOutput | null) => Promise<void>;
    isSubmitting: boolean;
    /** Идёт сдача устной работы на проверку. */
    isSubmittingForReview: boolean;
    /** Ошибка последней сдачи устной работы на проверку (например 409 «уже сдана»). */
    submitForReviewError: string | null;
    isCompleting: boolean;
    isExpired: boolean;
    retryComplete: () => void;
}
