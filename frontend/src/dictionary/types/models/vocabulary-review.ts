// Проверка «Произношения» учителем: попытка на проверке, отметка слова и её результат
// (зеркалят Java-DTO пакета vocabulary и enum VocabularyAttemptStatus бэкенда).
import type { VocabularyAttemptStatus } from './vocabulary-attempt';

/** Слово в проверке: тексты из словаря, запись ученика и отметка учителя. */
export interface VocabularyReviewWord {
    /** id строки ответа попытки — им подтверждается отметка. */
    id: number;
    sortOrder: number;
    word: string;
    /** null — строка словаря без транскрипции. */
    transcription: string | null;
    /** null — строка словаря без перевода. */
    translation: string | null;
    /** Запись ученика (/audio/files/{publicId}); null — записи нет. */
    audioUrl: string | null;
    /** Отметка учителя; null — ещё не проверено. */
    isCorrect: boolean | null;
}

/** Попытка на проверке (GET /api/vocabularies/{id}/review?studentId= — старейшая непроверенная). */
export interface VocabularyReviewAttempt {
    attemptId: number;
    studentId: number;
    /** Имя-фамилия ученика — заголовок страницы проверки. */
    studentName: string | null;
    status: VocabularyAttemptStatus;
    startedAt: string;
    /** null — попытка ещё не завершена. */
    completedAt: string | null;
    /** null — отметки ещё не подведены. */
    correctWords: number | null;
    vocabularyTitle: string;
    /** Слова в порядке показа ученику; непроверенные — isCorrect null. */
    words: VocabularyReviewWord[];
}

/** Тело POST /api/vocabularies/attempts/{attemptId}/review — отметка верно/неверно, правок нет. */
export interface VocabularyReviewMarkPayload {
    wordId: number;
    isCorrect: boolean;
}

/** Результат отметки: последний отмеченный слов завершает проверку — статус меняется. */
export interface VocabularyReviewMarkResponse {
    attemptId: number;
    status: VocabularyAttemptStatus;
    isCorrect: boolean | null;
    /** null — проверка ещё не завершена. */
    correctWords: number | null;
}
