import { format } from 'date-fns';

import { formatElapsed } from '@/student/utils';
import { VocabularyAttemptStatus } from '@/dictionary/types';
import type { PositionStripCellState } from '@/shared/widgets/PositionStrip/PositionStrip.tsx';
import type {
    DictionaryAttemptStatsValue,
    DictionaryTrainButtonState,
    StudentVocabularyListItem,
    VocabularyAttemptReport,
    VocabularyAttemptWord,
} from '@/dictionary/types';

/** Подпись выключенной кнопки «Пройти»: наступивших слов нет. */
export const DICTIONARY_NOTHING_DUE_LABEL = 'На сегодня всё. Следующее повторение завтра';

/** Слов за один проход — зеркалит VocabularyTrainingService.WORDS_PER_ATTEMPT бэка. */
export const DICTIONARY_WORDS_PER_ATTEMPT = 10;

/** Лимит записи одного слова, секунд: запись останавливается сама. */
export const DICTIONARY_RECORDING_MAX_SECONDS = 30;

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
 *  без вердикта (запись «Произношения») — нейтральное, текущее — выделено. */
export function getDictionaryWordStripState(
    word: VocabularyAttemptWord,
    currentWordId: number | null,
    checkResults: Readonly<Record<number, boolean>> = {},
): PositionStripCellState {
    const isCorrect = checkResults[word.id];
    if (isCorrect === true) {
        return 'correct';
    }
    if (isCorrect === false) {
        return 'incorrect';
    }
    return word.id === currentWordId ? 'current' : 'default';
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
