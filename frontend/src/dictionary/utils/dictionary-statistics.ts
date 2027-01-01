import { format } from 'date-fns';

import type { VocabularyStatisticsAttempt } from '@/dictionary/types';

/** Дата в истории тренировок «27.12»; пустая строка для битой даты. */
export function formatDictionaryHistoryDate(isoString: string): string {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '';
    return format(date, 'dd.MM');
}

/** Результат тренировки «10/12» (правильных из слов); null — итога нет («Произношение» на проверке). */
export function getDictionaryHistoryScore(attempt: VocabularyStatisticsAttempt): string | null {
    if (attempt.correctWords == null) {
        return null;
    }
    return `${attempt.correctWords}/${attempt.totalWords}`;
}
