import { VocabularyMode, VocabularyScope } from '@/dictionary/types';
import type { VocabularyListItem, VocabularyReviewWord } from '@/dictionary/types';
import type { PositionStripCellState } from '@/shared/widgets/PositionStrip/PositionStrip.tsx';

/** Состояние ячейки слова на полосе проверки: отмеченные — зелёные/красные, текущее — выделено. */
export function getDictionaryReviewStripState(
    word: VocabularyReviewWord,
    currentWordId: number | null,
): PositionStripCellState {
    if (word.isCorrect === true) {
        return 'correct';
    }
    if (word.isCorrect === false) {
        return 'incorrect';
    }
    return word.id === currentWordId ? 'current' : 'default';
}

/** Состояние кнопки проверки в строке списка. */
export interface DictionaryReviewButtonState {
    isDisabled: boolean;
    /** Общий словарь без выбранного ученика: кнопка активна, но клик показывает попап-подсказку. */
    needsStudent: boolean;
}

/**
 * Кнопка «Проверить произношение» в строке списка учителя. Рисуется только у «Произношения»;
 * проверять можно по выбранному ученику (фильтр «Ученик»), у индивидуального ученик свой.
 * Без выбора у общего — кнопка активна, если есть чьи-то попытки, а клик просит выбрать ученика.
 */
export function getDictionaryReviewButtonState(
    item: Pick<VocabularyListItem, 'mode' | 'scope' | 'students' | 'pendingReviewStudentIds'>,
    selectedStudentId: number | undefined,
): DictionaryReviewButtonState {
    const pending = item.pendingReviewStudentIds ?? [];
    if (item.mode !== VocabularyMode.PRONUNCIATION) {
        return { isDisabled: true, needsStudent: false };
    }
    if (selectedStudentId != null) {
        return { isDisabled: !pending.includes(selectedStudentId), needsStudent: false };
    }
    if (item.scope === VocabularyScope.INDIVIDUAL) {
        return { isDisabled: !item.students.some((student) => pending.includes(student.id)), needsStudent: false };
    }
    return { isDisabled: pending.length === 0, needsStudent: pending.length > 0 };
}
