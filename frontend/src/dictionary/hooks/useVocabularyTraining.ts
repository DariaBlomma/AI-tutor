import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { extractErrorMessage } from '@/core/api/utils/errors';
import type { RecorderOutput } from '@/shared/types';
import { DICTIONARY_ATTEMPT_REPORT_ROUTE } from '@/dictionary/data';
import { DictionaryService } from '@/dictionary/services';
import { VocabularyAttemptStatus } from '@/dictionary/types';
import type {
    DictionaryTrainingCheckResult,
    DictionaryTrainingStage,
    UseVocabularyTrainingResult,
    VocabularyAnswerResponse,
    VocabularyAttemptSession,
} from '@/dictionary/types';
import { buildMatchingOptions, getFirstUnansweredIndex, DICTIONARY_REVEAL_MS } from '@/dictionary/utils';

/** Ключ запроса списка ученика: после завершения попытки список обновляет streak и кнопку «Пройти». */
const STUDENT_LIST_QUERY_KEY = ['student-dictionaries', 'list'];

/** Сообщение бэка, когда слово словаря удалили, пока ученик проходил тренировку. */
const WORD_DELETED_ERROR = 'Слово удалено из словаря';

/** Словарь правится во время прохождения (строку удалили физически) — перечитываем попытку. */
function isDictionaryChangedError(error: unknown): boolean {
    return (extractErrorMessage(error as Error) ?? '').includes(WORD_DELETED_ERROR);
}

/**
 * Прохождение словаря: при открытии экрана стартует или продолжает попытку (POST attempts), каждый
 * ответ сохраняется на сервере сразу — брошенную попытку можно продолжить с первого неотвеченного
 * слова. «Новые слова» с этапом знакомства (showMatching) начинаются мэтчингом: вопросы закрываются
 * локально (closeMatchingQuestion), никуда не сохраняются и на прогресс не влияют, после последнего —
 * этап вписывания. Печатный ответ: «Проверить» сохраняет и показывает верность, через секунду с
 * небольшим следующее слово открывается само; после последнего — отчёт с той же задержкой, чтобы
 * верность последнего ответа была видна. Запись («Произношение») после отправки открывает следующее
 * слово сама — верность отметит учитель. Ответы сеанса отмечаются локально, чтобы следующее слово
 * открылось без перезагрузки.
 */
export function useVocabularyTraining(vocabularyId: number): UseVocabularyTrainingResult {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [session, setSession] = useState<VocabularyAttemptSession | null>(null);
    // Ответы этого сеанса: у записи нет URL в ответе сервера — отмечаем по id слова.
    const [answeredIds, setAnsweredIds] = useState<ReadonlySet<number>>(() => new Set());
    // Верности проверенных слов сеанса — для полосы цифр.
    const [checkResults, setCheckResults] = useState<Readonly<Record<number, boolean>>>({});
    // Результат показанной проверки — держим на экране до «Далее».
    const [checkedResult, setCheckedResult] = useState<DictionaryTrainingCheckResult | null>(null);
    // Вопросы мэтчинга знакомства, закрытые в этом сеансе, по id: результат этапа никуда не сохраняется.
    const [matchedIds, setMatchedIds] = useState<ReadonlySet<number>>(() => new Set());
    const redirectedRef = useRef(false);

    const startMutation = useMutation({
        mutationFn: () => DictionaryService.startAttempt(vocabularyId),
        onSuccess: (started) => {
            setAnsweredIds(new Set());
            setCheckResults({});
            setCheckedResult(null);
            setMatchedIds(new Set());
            setSession(started);
            if (started.status !== VocabularyAttemptStatus.IN_PROGRESS) {
                // Наступивших слов нет — сервер отдал последнюю попытку, отчёт по ней открываем сразу.
                goToReport(started.id);
            }
        },
    });

    // Старт или продолжение — при открытии экрана. Ровно один POST: в dev StrictMode эффект
    // вызывается дважды, а два запроса наперегонки создали бы две попытки (щит на бэке — позже).
    const { mutate: start } = startMutation;
    const startGuardRef = useRef(false);
    useEffect(() => {
        if (startGuardRef.current) {
            return;
        }
        startGuardRef.current = true;
        start();
    }, [start]);

    const goToReport = useCallback((attemptId: number) => {
        if (redirectedRef.current) {
            return;
        }
        redirectedRef.current = true;
        void queryClient.invalidateQueries({ queryKey: STUDENT_LIST_QUERY_KEY });
        void navigate({ to: DICTIONARY_ATTEMPT_REPORT_ROUTE, params: { attemptId: String(attemptId) } });
    }, [navigate, queryClient]);

    // Последний ответ завершает попытку: сначала показываем его верность, затем — отчёт.
    const reportTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => () => {
        if (reportTimerRef.current !== null) {
            clearTimeout(reportTimerRef.current);
        }
    }, []);
    const scheduleReport = useCallback((attemptId: number) => {
        if (reportTimerRef.current !== null) {
            return;
        }
        reportTimerRef.current = setTimeout(() => {
            reportTimerRef.current = null;
            goToReport(attemptId);
        }, DICTIONARY_REVEAL_MS);
    }, [goToReport]);

    /** Сохранённый ответ отмечаем; у печатного — запоминаем верность (показывается до «Далее»),
     *  если попытка завершена — уходим на отчёт. answer — текст ответа (для записи null). */
    const handleSaved = useCallback((response: VocabularyAnswerResponse, wordId: number, answer: string | null) => {
        setSession((prev) => prev === null ? prev : {
            ...prev,
            status: response.status,
            words: prev.words.map((word) => word.id === wordId && answer !== null ? { ...word, answer } : word),
        });
        setAnsweredIds((prev) => new Set(prev).add(wordId));
        setCheckedResult(
            response.isCorrect == null
                ? null
                : { wordId, isCorrect: response.isCorrect, correctAnswer: response.correctWord ?? null },
        );
        if (response.isCorrect != null) {
            setCheckResults((prev) => ({ ...prev, [wordId]: response.isCorrect as boolean }));
        }
        if (response.status !== VocabularyAttemptStatus.IN_PROGRESS) {
            scheduleReport(response.attemptId);
        }
    }, [scheduleReport]);

    const attemptId = session?.id ?? null;
    const answerMutation = useMutation({
        mutationFn: ({ wordId, answer }: { wordId: number; answer: string }) => {
            if (attemptId === null) {
                return Promise.reject(new Error('Попытка ещё не начата'));
            }
            return DictionaryService.submitAttemptAnswer(attemptId, { wordId, answer });
        },
        onSuccess: (response, { wordId, answer }) => handleSaved(response, wordId, answer),
        onError: (error) => {
            // Учитель удалил слово, пока ученик проходил: попытка перечитывается с оставшимися словами.
            if (isDictionaryChangedError(error)) {
                start();
            }
        },
    });
    const recordingMutation = useMutation({
        mutationFn: ({ wordId, recording }: { wordId: number; recording: RecorderOutput }) => {
            if (attemptId === null) {
                return Promise.reject(new Error('Попытка ещё не начата'));
            }
            return DictionaryService.uploadAttemptRecording(attemptId, wordId, recording);
        },
        onSuccess: (response, { wordId }) => handleSaved(response, wordId, null),
        onError: (error) => {
            if (isDictionaryChangedError(error)) {
                start();
            }
        },
    });

    const currentIndex = useMemo(
        () => (session ? getFirstUnansweredIndex(session.words, answeredIds) : -1),
        [session, answeredIds],
    );
    const currentWord = session && currentIndex >= 0 ? session.words[currentIndex] : null;

    const { mutate: submit, isPending: isSubmitting } = answerMutation;
    const { mutate: upload, isPending: isUploading } = recordingMutation;
    const currentWordId = currentWord?.id ?? null;
    const submitAnswer = useCallback((answer: string) => {
        if (currentWordId !== null) {
            submit({ wordId: currentWordId, answer });
        }
    }, [currentWordId, submit]);
    const uploadRecording = useCallback((recording: RecorderOutput) => {
        if (currentWordId !== null) {
            upload({ wordId: currentWordId, recording });
        }
    }, [currentWordId, upload]);

    const checkedWord = checkedResult == null || session === null
        ? null
        : session.words.find((word) => word.id === checkedResult.wordId) ?? null;

    const nextWord = useCallback(() => {
        setCheckedResult(null);
        if (session !== null && getFirstUnansweredIndex(session.words, answeredIds) === -1) {
            goToReport(session.id);
        }
    }, [answeredIds, goToReport, session]);

    const saveError = answerMutation.isError
        ? extractErrorMessage(answerMutation.error as Error)
        : recordingMutation.isError
          ? extractErrorMessage(recordingMutation.error as Error)
          : null;

    // Этап знакомства идёт, пока не закрыты все вопросы мэтчинга; продолжение вписывания и
    // повторение идут сразу вписыванием — showMatching у сервера false.
    const stage: DictionaryTrainingStage =
        session !== null && session.showMatching && matchedIds.size < session.words.length
            ? 'matching'
            : 'typing';
    const matchingWord = stage === 'matching' && session !== null
        ? session.words[matchedIds.size] ?? null
        : null;
    // Варианты вперемешку строятся один раз на вопрос: повторный рендер их не тасует заново.
    const matchingOptions = useMemo(
        () => (matchingWord === null || session?.matchingWords == null
            ? []
            : buildMatchingOptions(matchingWord, session.matchingWords)),
        [matchingWord, session],
    );
    const closeMatchingQuestion = useCallback(() => {
        if (matchingWord === null) {
            return;
        }
        setMatchedIds((prev) => new Set(prev).add(matchingWord.id));
    }, [matchingWord]);

    return {
        session,
        isLoading: startMutation.isPending,
        startError: startMutation.isError ? extractErrorMessage(startMutation.error as Error) : null,
        currentWord,
        position: currentIndex + 1,
        totalWords: session?.words.length ?? 0,
        checkedResult,
        checkedWord,
        checkResults,
        stage,
        matchingWord,
        matchingOptions,
        matchedIds,
        closeMatchingQuestion,
        nextWord,
        submitAnswer,
        uploadRecording,
        isSaving: isSubmitting || isUploading,
        saveError,
    };
}
