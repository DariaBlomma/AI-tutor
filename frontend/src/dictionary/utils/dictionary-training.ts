import { format } from 'date-fns';

import { formatElapsed } from '@/student/utils';
import { VocabularyAttemptStatus } from '@/dictionary/types';
import type {
    DictionaryAttemptStatsValue,
    DictionaryMatchingOption,
    DictionaryTrainButtonState,
    StudentVocabularyListItem,
    VocabularyAttemptReport,
    VocabularyAttemptWord,
    VocabularyMatchingPoolWord,
} from '@/dictionary/types';
import type { PositionStripCellState } from '@/shared/widgets/PositionStrip/PositionStrip.tsx';

/** Подпись выключенной кнопки «Пройти»: наступивших слов нет. */
export const DICTIONARY_NOTHING_DUE_LABEL = 'На сегодня всё. Следующее повторение завтра';

/** Слов за один проход — зеркалит VocabularyTrainingService.WORDS_PER_ATTEMPT бэка. */
export const DICTIONARY_WORDS_PER_ATTEMPT = 10;

/** Лимит записи одного слова, секунд: запись останавливается сама. */
export const DICTIONARY_RECORDING_MAX_SECONDS = 30;

/** Вариантов в вопросе мэтчинга знакомства: верное слово и три других из словаря. */
export const DICTIONARY_MATCHING_OPTION_COUNT = 4;

/** Сколько показывается результат проверки (мэтчинг и вписывание), мс — затем открывается
 *  следующее слово (или отчёт, если слова кончились). */
export const DICTIONARY_REVEAL_MS = 1200;

/** Кнопка «Пройти»: незаконченная попытка → «Продолжить», иначе наступившие слова → «Пройти», иначе серая с подписью. */
export function getDictionaryTrainButtonState(
    item: Pick<StudentVocabularyListItem, 'title' | 'dueWordsCount' | 'activeAttemptId'>,
): DictionaryTrainButtonState {
    if (item.activeAttemptId != null) {
        return { label: `Продолжить словарь «${item.title}»`, isDisabled: false };
    }
    if (item.dueWordsCount > 0) {
        return { label: `Пройти словарь «${item.title}»`, isDisabled: false };
    }
    return { label: DICTIONARY_NOTHING_DUE_LABEL, isDisabled: true };
}

/** Индекс первого неотвеченного слова — с него продолжается попытка; -1 — все слова отвечены.
 *  Сохранённый ответ — в самом слове (answer/audioUrl с сервера) или в answeredIds (ответы этого сеанса: у записи нет URL в ответе сервера).
 *  Отсутствие поля в JSON — тоже «не отвечено». */
export function getFirstUnansweredIndex(
    words: ReadonlyArray<VocabularyAttemptWord>,
    answeredIds: ReadonlySet<number> = new Set(),
): number {
    return words.findIndex((word) => word.answer == null && word.audioUrl == null && !answeredIds.has(word.id));
}

/** Состояние ячейки слова на полосе прохождения: верно/неверно по проверке этого сеанса, отвеченное
 *  без вердикта (запись «Произношения») — нейтральное, текущее — выделено. matchedIds — вопросы
 *  мэтчинга знакомства закрыли: на его этапе показываются пройденными, на вписывании — как обычно. */
export function getDictionaryWordStripState(
    word: VocabularyAttemptWord,
    currentWordId: number | null,
    checkResults: Readonly<Record<number, boolean>> = {},
    matchedIds: ReadonlySet<number> = new Set(),
): PositionStripCellState {
    const isCorrect = checkResults[word.id];
    if (isCorrect === true) {
        return 'correct';
    }
    if (isCorrect === false) {
        return 'incorrect';
    }
    if (matchedIds.has(word.id)) {
        return 'done';
    }
    return word.id === currentWordId ? 'current' : 'default';
}

/** Перемешанная копия списка (Фишер—Йетс); random подменяется в тестах. */
export function shuffled<T>(items: ReadonlyArray<T>, random: () => number = Math.random): T[] {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i -= 1) {
        const j = Math.floor(random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

/**
 * Варианты вопроса мэтчинга знакомства: верное слово попытки и случайные другие слова словаря,
 * вперемешку. Ключ префиксом различает слова попытки и словаря — их id из разных последовательностей.
 */
export function buildMatchingOptions(
    correct: VocabularyAttemptWord,
    pool: ReadonlyArray<VocabularyMatchingPoolWord>,
    random: () => number = Math.random,
): DictionaryMatchingOption[] {
    const distractors = shuffled(
        pool.filter((word) => word.word !== correct.word),
        random,
    )
        .slice(0, DICTIONARY_MATCHING_OPTION_COUNT - 1)
        .map((word) => ({ key: `d-${word.id}`, word: word.word, isCorrect: false }));
    return shuffled(
        [{ key: `w-${correct.id}`, word: correct.word ?? '', isCorrect: true }, ...distractors],
        random,
    );
}

/** Итоги попытки для таблицы отчёта: время, ошибок, слов, правильных, точность; до подведения итога — null. */
export function getDictionaryAttemptStats(report: VocabularyAttemptReport): DictionaryAttemptStatsValue {
    return {
        duration: report.durationSeconds == null ? null : formatElapsed(report.durationSeconds),
        errors: report.correctWords == null ? null : report.totalWords - report.correctWords,
        total: report.totalWords,
        correct: report.correctWords == null ? null : report.correctWords,
        accuracy: report.accuracyPercent == null ? null : `${report.accuracyPercent}%`,
    };
}

/** Дата и время попытки «27.12.2026, 14:30»; пустая строка для битой даты. */
export function formatDictionaryAttemptDate(isoString: string): string {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '';
    return format(date, 'dd.MM.yyyy, HH:mm');
}

/** Попытка завершена (выполнена или на проверке) — разбор показываем, продолжать нельзя. */
export function isDictionaryAttemptFinished(status: VocabularyAttemptStatus): boolean {
    return status !== VocabularyAttemptStatus.IN_PROGRESS;
}
