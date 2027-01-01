// Прохождение словаря учеником: DTO попытки (зеркалят Java-DTO пакета vocabulary
// и enum VocabularyAttemptStatus бэкенда).
import { VocabularyMode } from './vocabulary';

/** Зеркалит com.aitutor.backend.enums.VocabularyAttemptStatus — статус тренировки, как у работы ученика:
 *  IN_PROGRESS — проходит (ответы сохраняются по ходу, можно продолжить),
 *  PENDING_REVIEW — «Произношение» сдано, ждёт отметок учителя,
 *  COMPLETED — выполнен. */
export enum VocabularyAttemptStatus {
    IN_PROGRESS = 'IN_PROGRESS',
    PENDING_REVIEW = 'PENDING_REVIEW',
    COMPLETED = 'COMPLETED',
}

/** Слово словаря для вариантов мэтчинга знакомства. */
export interface VocabularyMatchingPoolWord {
    /** id строки словаря. */
    id: number;
    word: string;
}

/** Слово попытки для прохождения: вопрос ученику и уже сохранённый ответ. */
export interface VocabularyAttemptWord {
    /** id строки ответа попытки — им подтверждается ответ. */
    id: number;
    sortOrder: number;
    /** Вопрос: перевод («Новые слова») или само слово («Произношение»); английское слово у «Новых слов» не отдаётся. */
    prompt: string | null;
    /** Только для «Произношения». */
    transcription: string | null;
    /** Английское слово — только когда показывается мэтчинг знакомства; иначе null/нет поля. */
    word: string | null;
    /** Сохранённый печатный ответ; null — текста нет. */
    answer: string | null;
    /** Верность сохранённого ответа; null — ответа нет или это запись («Произношение» ждёт учителя). */
    isCorrect: boolean | null;
    /** URL сохранённой записи (/audio/files/{publicId}); null — записи нет. */
    audioUrl: string | null;
}

/** Попытка для прохождения (POST /api/student/vocabularies/{id}/attempts — старт или продолжение). */
export interface VocabularyAttemptSession {
    id: number;
    vocabularyId: number;
    title: string;
    mode: VocabularyMode;
    status: VocabularyAttemptStatus;
    startedAt: string;
    /** Этап знакомства перед вписыванием: слова попытки не учились и не отвечены (только «Новые слова»). */
    showMatching: boolean;
    /** Варианты мэтчинга — все слова словаря; заполняется только при showMatching. */
    matchingWords: VocabularyMatchingPoolWord[] | null;
    /** Слова в порядке показа с сохранёнными ответами. */
    words: VocabularyAttemptWord[];
}

/** Тело POST /api/student/vocabularies/attempts/{id}/answers — печатный ответ на слово. */
export interface VocabularyAnswerPayload {
    wordId: number;
    answer: string;
}

/** Результат сохранённого ответа: последний ответ завершает попытку — статус меняется.
 *  isCorrect — верность печатного ответа («Новые слова»), показывается сразу; записи — null.
 *  correctWord — правильное английское слово при ошибке (чтобы показать его после «Проверить»). */
export interface VocabularyAnswerResponse {
    attemptId: number;
    status: VocabularyAttemptStatus;
    isCorrect: boolean | null;
    correctWord: string | null;
}

/** Слово детального отчёта: снимок слова, ответ ученика и результат. */
export interface VocabularyAttemptReportWord {
    sortOrder: number;
    word: string;
    transcription: string | null;
    translation: string | null;
    /** Печатный ответ; null — «Произношение». */
    studentAnswer: string | null;
    /** Запись ученика (/audio/files/{publicId}); null — записи нет. */
    audioUrl: string | null;
    /** null — правильность неизвестна (запись ждёт отметки учителя). */
    isCorrect: boolean | null;
}

/** Детальный отчёт по попытке (GET /api/student/vocabularies/attempts/{id}). Итоги известны только у завершённой и проверенной попытки. */
export interface VocabularyAttemptReport {
    id: number;
    status: VocabularyAttemptStatus;
    mode: VocabularyMode;
    startedAt: string;
    /** null — попытка не закончена. */
    completedAt: string | null;
    /** Секунд прохождения; null — попытка не закончена. */
    durationSeconds: number | null;
    totalWords: number;
    /** null — итог ещё не подведён (на проверке или не закончена). */
    correctWords: number | null;
    /** Доля правильных, %; null — итог ещё не подведён. */
    accuracyPercent: number | null;
    vocabularyId: number;
    vocabularyTitle: string;
    courseName: string;
    /** null — словарь без урока. */
    lessonTitle: string | null;
    /** Разбор по словам в порядке показа. */
    words: VocabularyAttemptReportWord[];
}
