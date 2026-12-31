// Прохождение словаря и отчёт по попытке: пропсы экранов, виджетов и блоков, результаты хуков.
import type { RecorderOutput } from '@/shared/types';
import type { ResultTone } from '@/shared/utils';
import type {
    VocabularyAttemptReport,
    VocabularyAttemptReportWord,
    VocabularyAttemptSession,
    VocabularyAttemptWord,
} from '@/dictionary/types';

/** Пропсы экрана прохождения словаря: id словаря из роута. */
export interface DictionaryTrainingViewProps {
    dictionaryId: number;
}

/** Пропсы виджета прохождения: сам начинает или продолжает попытку и сохраняет ответы. */
export interface DictionaryTrainingSessionProps {
    dictionaryId: number;
}

/** Результат проверки слова: верно/неверно и правильный ответ, если ответ был неверным. */
export interface DictionaryTrainingCheckResult {
    /** id проверенной строки ответа попытки. */
    wordId: number;
    isCorrect: boolean;
    /** Правильное английское слово; null — ответ был верным (или это запись «Произношения»). */
    correctAnswer: string | null;
}

/** Пропсы поля печатного ответа («Новые слова»): «Проверить» сохраняет ответ и показывает верность,
 *  кнопка меняется на «Далее» — открывает следующее слово. */
export interface DictionaryTrainingAnswerProps {
    /** Идёт сохранение ответа — инпут заблокирован. */
    isDisabled: boolean;
    /** Результат проверки текущего слова; null — слово ещё не проверено. */
    result: DictionaryTrainingCheckResult | null;
    onCheck: (answer: string) => void;
    onNext: () => void;
}

/** Пропсы строки прогресса прохождения: «3 из 10» и заполненная полоса. */
export interface DictionaryTrainingProgressProps {
    /** Номер текущего слова с единицы. */
    position: number;
    total: number;
}

/** Пропсы блока записи слова («Произношение»). */
export interface DictionaryTrainingRecorderProps {
    /** Идёт загрузка записи на сервер. */
    isUploading: boolean;
    /** Загрузка записи не удалась — показываем «Отправить ещё раз». */
    isUploadFailed: boolean;
    /** Запись остановлена и готова к отправке. */
    onRecorded: (recording: RecorderOutput) => void;
}

/** Состояние кнопки «Пройти» в строке списка ученика. */
export interface DictionaryTrainButtonState {
    label: string;
    isDisabled: boolean;
}

/** Итоги попытки для таблицы отчёта. */
export interface DictionaryAttemptStatsValue {
    /** «4 мин 20 с»; null — попытка не закончена. */
    duration: string | null;
    /** totalWords − correctWords; null — итог ещё не подведён. */
    errors: number | null;
    total: number;
    /** null — итог ещё не подведён. */
    correct: number | null;
    /** «83%»; null — итог ещё не подведён. */
    accuracy: string | null;
}

/** Пропсы таблицы итогов попытки (глупый блок): класс — раскладка со стороны виджета отчёта,
 *  accuracyTone — цвет точности по проценту (.getResultTone), null — итог ещё не подведён. */
export interface DictionaryAttemptStatsProps {
    className?: string;
    stats: DictionaryAttemptStatsValue;
    accuracyTone: ResultTone | null;
}

/** Ячейка таблицы итогов: подпись и значение (null — прочерк). */
export type DictionaryAttemptStatCell = readonly [label: string, value: string | number | null];

/** Пропсы карточки слова в отчёте (глупый блок). */
export interface DictionaryAttemptWordCardProps {
    /** Номер слова по порядку (с единицы). */
    position: number;
    word: VocabularyAttemptReportWord;
    /** «Произношение»: показываем слово с транскрипцией и запись вместо печатного ответа. */
    isPronunciation: boolean;
}

/** Пропсы отчётной страницы: id попытки из роута. */
export interface DictionaryAttemptReportViewProps {
    attemptId: number;
}

/** Пропсы виджета отчёта: сам загружает отчёт. */
export interface DictionaryAttemptReportProps {
    attemptId: number;
}

/** Результат хука прохождения: попытка, текущее слово, сохранение и проверка ответов. */
export interface UseVocabularyTrainingResult {
    session: VocabularyAttemptSession | null;
    isLoading: boolean;
    /** Текст ошибки старта (например, «На сегодня всё…») или null. */
    startError: string | null;
    /** Текущее слово — первое неотвеченное; null, пока попытки нет или все слова отвечены. */
    currentWord: VocabularyAttemptWord | null;
    /** Номер текущего слова с единицей. */
    position: number;
    totalWords: number;
    /** Результат последней проверки («Новые слова»); null — слово ещё не проверено или это запись. */
    checkedResult: DictionaryTrainingCheckResult | null;
    /** Слово, чей результат проверки показан, пока не нажато «Далее»; null — обычно. */
    checkedWord: VocabularyAttemptWord | null;
    /** Верности слов этого сеанса по id — для полосы цифр; без проверенных ответов — пустая. */
    checkResults: Readonly<Record<number, boolean>>;
    /** «Далее»: открыть следующее слово; после последнего — детальный отчёт. */
    nextWord: () => void;
    /** Печатный ответ («Новые слова») — сохраняется на сервере; ошибки в saveError. */
    submitAnswer: (answer: string) => void;
    /** Запись слова («Произношение») — сохраняется на сервере; ошибки в saveError. */
    uploadRecording: (recording: RecorderOutput) => void;
    isSaving: boolean;
    /** Текст ошибки сохранения ответа или null. */
    saveError: string | null;
}

/** Результат хука отчёта по попытке. */
export interface UseVocabularyAttemptReportResult {
    report: VocabularyAttemptReport | null;
    isLoading: boolean;
    /** Текст ошибки загрузки или null. */
    error: string | null;
    reload: () => void;
}
