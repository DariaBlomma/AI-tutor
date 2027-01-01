import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';

import { extractErrorMessage } from '@/core/api/utils/errors';
import { DICTIONARY_STATISTICS_ROUTE } from '@/dictionary/data';
import { DictionaryService } from '@/dictionary/services';
import type {
    DictionaryReviewVerdict,
    UseDictionaryReviewResult,
    VocabularyReviewAttempt,
} from '@/dictionary/types';
import { DICTIONARY_REVEAL_MS } from '@/dictionary/utils';

/** Сообщение бэка, когда проверять больше нечего: попыток на проверке у ученика нет. */
const NOTHING_TO_REVIEW_ERROR = 'Все попытки уже проверены';

function isNothingToReviewError(error: unknown): boolean {
    return (extractErrorMessage(error as Error) ?? '').includes(NOTHING_TO_REVIEW_ERROR);
}

/**
 * Проверка «Произношения» учителем: при открытии экрана загружается старейшая попытка ученика на
 * проверке, отметка (верно/неверно) сохраняется на сервере сразу — брошенную проверку можно
 * продолжить с первого неотмеченного слова, правок отметок нет. После отметки через секунду с
 * небольшим открывается следующее слово; после последнего — следующая попытка этого ученика,
 * а когда проверять нечего — переход на страницу статистики этого словаря.
 */
export function useDictionaryReview(vocabularyId: number, studentId: number): UseDictionaryReviewResult {
    const navigate = useNavigate();
    const [attempt, setAttempt] = useState<VocabularyReviewAttempt | null>(null);
    // Отметка показанного слова — на экране до автоперехода.
    const [verdict, setVerdict] = useState<DictionaryReviewVerdict | null>(null);
    const [isDone, setIsDone] = useState(false);
    const [startError, setStartError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [markError, setMarkError] = useState<string | null>(null);
    const nextTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => () => {
        if (nextTimerRef.current !== null) {
            clearTimeout(nextTimerRef.current);
        }
    }, []);

    // isSilent — переход к следующей попытке в очереди: пустая очередь означает, что проверка
    // завершена — идём на страницу статистики этого словаря. Пустая очередь при открытии экрана —
    // просто «Всё проверено» (кнопка стала активной по устаревшему списку).
    const load = useCallback(async (isSilent: boolean) => {
        try {
            const next = await DictionaryService.getReviewAttempt(vocabularyId, studentId);
            setAttempt(next);
            setVerdict(null);
            setMarkError(null);
            setStartError(null);
        } catch (error) {
            if (isSilent) {
                void navigate({
                    to: DICTIONARY_STATISTICS_ROUTE,
                    params: { dictionaryId: String(vocabularyId) },
                    search: { studentId: undefined },
                });
                return;
            }
            if (isNothingToReviewError(error)) {
                setIsDone(true);
                setStartError(null);
            } else {
                setStartError(extractErrorMessage(error as Error));
            }
        }
    }, [navigate, studentId, vocabularyId]);

    // Загрузка — при открытии экрана, ровно один раз (в dev StrictMode эффект вызывается дважды).
    const loadGuardRef = useRef(false);
    useEffect(() => {
        if (loadGuardRef.current) {
            return;
        }
        loadGuardRef.current = true;
        void load(false);
    }, [load]);

    const mark = useCallback((isCorrect: boolean) => {
        if (attempt === null) {
            return;
        }
        const current = attempt.words.find((word) => word.isCorrect == null);
        if (!current || isSaving || nextTimerRef.current !== null) {
            return;
        }
        setIsSaving(true);
        setMarkError(null);
        DictionaryService.markReviewAnswer(attempt.attemptId, { wordId: current.id, isCorrect })
            .then((response) => {
                setIsSaving(false);
                // Отметка сохранена: красим слово сразу, верность держится на экране до перехода.
                setAttempt((prev) => prev === null ? prev : {
                    ...prev,
                    status: response.status,
                    correctWords: response.correctWords,
                    words: prev.words.map((candidate) => candidate.id === current.id
                        ? { ...candidate, isCorrect: response.isCorrect }
                        : candidate),
                });
                setVerdict({ wordId: current.id, isCorrect });
                if (response.status !== 'COMPLETED') {
                    return;
                }
                // Проверка попытки завершена: через паузу — следующая попытка этого ученика.
                nextTimerRef.current = setTimeout(() => {
                    nextTimerRef.current = null;
                    void load(true);
                }, DICTIONARY_REVEAL_MS);
            })
            .catch((error) => {
                setIsSaving(false);
                setMarkError(extractErrorMessage(error as Error));
            });
    }, [attempt, isSaving, load]);

    const currentIndex = useMemo(
        () => (attempt ? attempt.words.findIndex((word) => word.isCorrect == null) : -1),
        [attempt],
    );
    const currentWord = attempt && currentIndex >= 0 ? attempt.words[currentIndex] : null;

    return {
        attempt,
        isLoading: attempt === null && startError === null && !isDone,
        startError,
        currentWord,
        position: currentIndex + 1,
        totalWords: attempt?.words.length ?? 0,
        verdict,
        mark,
        isSaving,
        markError,
        isDone,
    };
}
