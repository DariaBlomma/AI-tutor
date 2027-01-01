import { formatDictionaryHistoryDate, getDictionaryHistoryScore } from '@/dictionary/utils';
import type { VocabularyStatisticsAttempt } from '@/dictionary/types';

/** Данные для утилит страницы статистики словаря: выполненная тренировка и «Произношение» на проверке. */
const completedAttempt: VocabularyStatisticsAttempt = {
    id: 901,
    status: 'COMPLETED' as VocabularyStatisticsAttempt['status'],
    completedAt: '2026-12-27T11:30:00Z',
    totalWords: 12,
    correctWords: 10,
    accuracyPercent: 83,
};

const pendingAttempt: VocabularyStatisticsAttempt = {
    id: 902,
    status: 'PENDING_REVIEW' as VocabularyStatisticsAttempt['status'],
    completedAt: '2026-12-20T09:00:00Z',
    totalWords: 10,
    correctWords: null,
    accuracyPercent: null,
};

describe('formatDictionaryHistoryDate', () => {
    it('форматирует момент завершения в «дд.ММ»', () => {
        expect(formatDictionaryHistoryDate('2026-12-27T11:30:00Z')).toBe('27.12');
    });

    it('возвращает пустую строку для битой даты', () => {
        expect(formatDictionaryHistoryDate('не дата')).toBe('');
    });
});

describe('getDictionaryHistoryScore', () => {
    it('возвращает «правильных/слов» у выполненной тренировки', () => {
        expect(getDictionaryHistoryScore(completedAttempt)).toBe('10/12');
    });

    it('возвращает null у «Произношения» до проверки учителя', () => {
        expect(getDictionaryHistoryScore(pendingAttempt)).toBeNull();
    });
});
