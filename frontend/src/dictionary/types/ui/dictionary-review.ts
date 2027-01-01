// Проверка «Произношения» учителем: пропсы экрана и виджета, результат проверки, хука.
import type { VocabularyReviewAttempt, VocabularyReviewWord } from '@/dictionary/types';

/** Пропсы страницы проверки: id словаря и ученик — из фильтра списка. */
export interface DictionaryReviewViewProps {
    dictionaryId: number;
    studentId: number;
}

/** Пропсы виджета проверки: сам загружает попытку и сохраняет отметки. */
export interface DictionaryReviewSessionProps {
    dictionaryId: number;
    studentId: number;
}

/** Отметка последнего слова — держится на экране до автоперехода к следующему. */
export interface DictionaryReviewVerdict {
    wordId: number;
    isCorrect: boolean;
}

/** Пропсы кнопок отметки: верно/неверно, результат показывается до автоперехода. */
export interface DictionaryReviewActionsProps {
    /** Идёт сохранение отметки — кнопки заблокированы. */
    isDisabled: boolean;
    /** Отметка показанного слова; null — слово ещё не отмечено. */
    verdict: DictionaryReviewVerdict | null;
    wordId: number;
    onMark: (isCorrect: boolean) => void;
}

/** Результат хука проверки: попытка, текущее слово, отметки и очередь. */
export interface UseDictionaryReviewResult {
    attempt: VocabularyReviewAttempt | null;
    isLoading: boolean;
    /** Текст ошибки загрузки (в том числе «Все попытки уже проверены») или null. */
    startError: string | null;
    /** Текущее слово — первое неотмеченное; null, пока попытки нет или все отмечены. */
    currentWord: VocabularyReviewWord | null;
    /** Номер текущего слова с единицы. */
    position: number;
    totalWords: number;
    /** Отметка последнего слова — на экране до автоперехода. */
    verdict: DictionaryReviewVerdict | null;
    /** Отметить текущее слово верно/неверно (без правок). */
    mark: (isCorrect: boolean) => void;
    isSaving: boolean;
    /** Текст ошибки отметки или null. */
    markError: string | null;
    /** Все попытки ученика проверены — вместо попытки показывается «Всё проверено». */
    isDone: boolean;
}
