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

/** Этап прохождения «Новых слов»: сначала знакомство мэтчингом, потом вписывание. */
export type DictionaryTrainingStage = 'matching' | 'typing';

/** Вариант вопроса мэтчинга знакомства: английское слово; isCorrect — верный ответ. */
export interface DictionaryMatchingOption {
    /** Устойчивый ключ рендера (префикс различает слова попытки и словаря). */
    key: string;
    word: string;
    isCorrect: boolean;
}

/** Пропсы вопроса мэтчинга знакомства: перевод и четыре карточки английских слов из словаря.
 *  Одна попытка: выбор сразу показывает верную карточку (неверный выбор — красным), затем
 *  вопрос закрывается сам. Результат мэтчинга нигде не сохраняется и на прогресс не влияет. */
export interface DictionaryTrainingMatchingProps {
    /** Вопрос — перевод. */
    prompt: string;
    /** Варианты вперемешку. */
    options: DictionaryMatchingOption[];
    /** Вопрос закрыт — открыть следующий (последний закрывает этап знакомства). */
    onAnswered: () => void;
}

/** Пропсы поля печатного ответа («Новые слова»): «Проверить» сохраняет ответ и показывает верность,
 *  затем onNext открывает следующее слово сам — виджет держит результат на экране и зовёт его с задержкой. */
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
    /** Этап прохождения: знакомство мэтчингом (только новые слова) или вписывание. */
    stage: DictionaryTrainingStage;
    /** Текущий вопрос мэтчинга; null — этап вписывания. */
    matchingWord: VocabularyAttemptWord | null;
    /** Варианты текущего вопроса мэтчинга. */
    matchingOptions: DictionaryMatchingOption[];
    /** Вопросы мэтчинга, закрытые в этом сеансе, по id — для полосы цифр. */
    matchedIds: ReadonlySet<number>;
    /** Закрыть вопрос мэтчинга: открыть следующий, после последнего — этап вписывания. */
    closeMatchingQuestion: () => void;
    /** Открыть следующее слово (виджет зовёт после задержки показа верности); после последнего — детальный отчёт. */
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
