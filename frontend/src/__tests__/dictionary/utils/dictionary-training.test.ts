import { fakeStudentVocabularyListItem, fakeVocabularyAttemptReport } from '@/__tests__/fakeData';
import type { VocabularyAttemptWord } from '@/dictionary/types';
import { VocabularyAttemptStatus } from '@/dictionary/types';
import {
    DICTIONARY_NOTHING_DUE_LABEL,
    buildMatchingOptions,
    formatDictionaryAttemptDate,
    getDictionaryAttemptStats,
    getDictionaryTrainButtonState,
    getDictionaryWordStripState,
    getFirstUnansweredIndex,
    isDictionaryAttemptFinished,
    shuffled,
} from '@/dictionary/utils';

describe('getDictionaryTrainButtonState', () => {
    it('offers to continue an unfinished attempt', () => {
        expect(getDictionaryTrainButtonState({ ...fakeStudentVocabularyListItem, activeAttemptId: 900 }))
            .toStrictEqual({ label: 'Продолжить словарь «Unit 5 - Food & Drinks»', isDisabled: false });
    });

    it('offers to pass when words are due', () => {
        expect(getDictionaryTrainButtonState(fakeStudentVocabularyListItem))
            .toStrictEqual({ label: 'Пройти словарь «Unit 5 - Food & Drinks»', isDisabled: false });
    });

    it('is disabled with a caption when nothing is due', () => {
        expect(getDictionaryTrainButtonState({ ...fakeStudentVocabularyListItem, dueWordsCount: 0 }))
            .toStrictEqual({ label: DICTIONARY_NOTHING_DUE_LABEL, isDisabled: true });
    });
});

describe('getFirstUnansweredIndex', () => {
    const words = [
        { id: 1, sortOrder: 1, prompt: 'верить', transcription: null, word: null, answer: 'believe', isCorrect: true, audioUrl: null },
        { id: 2, sortOrder: 2, prompt: 'выдумывать', transcription: null, word: null, answer: null, isCorrect: null, audioUrl: null },
        { id: 3, sortOrder: 3, prompt: 'вкусный', transcription: null, word: null, answer: null, isCorrect: null, audioUrl: '/audio/files/x' },
    ];

    it('returns the first word without an answer', () => {
        expect(getFirstUnansweredIndex(words)).toStrictEqual(1);
    });

    it('skips words answered in the current session', () => {
        expect(getFirstUnansweredIndex(words, new Set([2]))).toStrictEqual(-1);
    });

    it('returns 0 for a fresh attempt and -1 for an empty list', () => {
        expect(getFirstUnansweredIndex(words.map((word) => ({ ...word, answer: null, audioUrl: null }))))
            .toStrictEqual(0);
        expect(getFirstUnansweredIndex([])).toStrictEqual(-1);
    });

    it('treats fields missing from the JSON as unanswered — the server does not serialize nulls', () => {
        // Реальный ответ бэка: полей answer/audioUrl нет вовсе (undefined), а не null.
        const withoutAnswers = words.map((word) => ({
            id: word.id,
            sortOrder: word.sortOrder,
            prompt: word.prompt,
            transcription: word.transcription,
        })) as VocabularyAttemptWord[];
        expect(getFirstUnansweredIndex(withoutAnswers)).toStrictEqual(0);
    });
});

describe('shuffled', () => {
    it('returns a permutation of the same items', () => {
        expect(shuffled([1, 2, 3, 4], () => 0.5).sort()).toStrictEqual([1, 2, 3, 4]);
    });

    it('follows the injected random source', () => {
        // random() = 0 всегда даёт j = 0: каждая карта меняется с первой позицией.
        expect(shuffled(['a', 'b', 'c', 'd'], () => 0)).toStrictEqual(['b', 'c', 'd', 'a']);
    });

    it('does not mutate the source list', () => {
        const source = [1, 2, 3];
        shuffled(source, () => 0.9);
        expect(source).toStrictEqual([1, 2, 3]);
    });
});

describe('buildMatchingOptions', () => {
    const pool = [
        { id: 11, word: 'believe' },
        { id: 12, word: 'make up' },
        { id: 13, word: 'delicious' },
        { id: 14, word: 'reliable' },
        { id: 15, word: 'give up' },
    ];
    const correct: VocabularyAttemptWord = {
        id: 1, sortOrder: 1, prompt: 'верить', transcription: null, word: 'believe', answer: null, isCorrect: null, audioUrl: null,
    };

    it('builds four shuffled options with exactly one correct', () => {
        const options = buildMatchingOptions(correct, pool, () => 0.4);
        expect(options).toHaveLength(4);
        expect(options.filter((option) => option.isCorrect)).toStrictEqual([
            { key: 'w-1', word: 'believe', isCorrect: true },
        ]);
        // Все варианты разные, верное слово среди них.
        expect(new Set(options.map((option) => option.word)).size).toStrictEqual(4);
        expect(options.some((option) => option.word === 'believe')).toBe(true);
    });

    it('does not repeat the correct word among distractors', () => {
        const options = buildMatchingOptions(correct, [
            { id: 11, word: 'believe' },
            { id: 21, word: 'believe' },
            { id: 13, word: 'delicious' },
        ], () => 0.1);
        expect(options.filter((option) => option.word === 'believe')).toHaveLength(1);
    });

    it('keeps fewer options when the pool is short', () => {
        const options = buildMatchingOptions(correct, [{ id: 11, word: 'believe' }], () => 0.3);
        expect(options).toStrictEqual([{ key: 'w-1', word: 'believe', isCorrect: true }]);
    });
});

describe('getDictionaryAttemptStats', () => {
    it('maps a finished attempt to time, errors, words, correct and accuracy', () => {
        expect(getDictionaryAttemptStats(fakeVocabularyAttemptReport)).toStrictEqual({
            duration: '4 мин 20 с',
            errors: 1,
            total: 3,
            correct: 2,
            accuracy: '67%',
        });
    });

    it('keeps totals null while the attempt is pending review or unfinished', () => {
        const pending = {
            ...fakeVocabularyAttemptReport,
            status: VocabularyAttemptStatus.PENDING_REVIEW,
            correctWords: null,
            accuracyPercent: null,
        };
        expect(getDictionaryAttemptStats(pending)).toStrictEqual({
            duration: '4 мин 20 с',
            errors: null,
            total: 3,
            correct: null,
            accuracy: null,
        });
        const unfinished = { ...pending, status: VocabularyAttemptStatus.IN_PROGRESS, durationSeconds: null };
        expect(getDictionaryAttemptStats(unfinished).duration).toStrictEqual(null);
    });

    it('keeps totals null when the fields are missing from the JSON', () => {
        // Сервер не сериализует null-поля: до подведения итога correctWords/accuracyPercent в ответе нет.
        const pending = {
            ...fakeVocabularyAttemptReport,
            status: VocabularyAttemptStatus.PENDING_REVIEW,
        };
        delete (pending as Partial<typeof pending>).correctWords;
        delete (pending as Partial<typeof pending>).accuracyPercent;
        expect(getDictionaryAttemptStats(pending)).toStrictEqual({
            duration: '4 мин 20 с',
            errors: null,
            total: 3,
            correct: null,
            accuracy: null,
        });
    });
});

describe('formatDictionaryAttemptDate', () => {
    it('formats date and time of the attempt', () => {
        expect(formatDictionaryAttemptDate('2026-12-27T11:10:00Z')).toMatch(/^\d{2}\.\d{2}\.2026, \d{2}:\d{2}$/);
    });

    it('returns an empty string for a broken date', () => {
        expect(formatDictionaryAttemptDate('not a date')).toStrictEqual('');
    });
});

describe('getDictionaryWordStripState', () => {
    const word = (id: number, isCorrect: boolean | null = null): VocabularyAttemptWord =>
        ({ id, sortOrder: id, prompt: 'верить', transcription: null, word: null, answer: null, isCorrect, audioUrl: null });

    it('colors words green and red by the attempt word correctness — resumed answers included', () => {
        expect(getDictionaryWordStripState(word(1, true), null)).toStrictEqual('correct');
        expect(getDictionaryWordStripState(word(2, false), null)).toStrictEqual('incorrect');
    });

    it('marks the current word and keeps answered-but-unverified words neutral', () => {
        expect(getDictionaryWordStripState(word(3), 3)).toStrictEqual('current');
        expect(getDictionaryWordStripState(word(4), null)).toStrictEqual('default');
    });

    it('shows closed matching questions as done on the matching stage', () => {
        expect(getDictionaryWordStripState(word(1), 2, new Set([1]))).toStrictEqual('done');
        expect(getDictionaryWordStripState(word(2), 2, new Set([1]))).toStrictEqual('current');
        // На этапе вписывания matchedIds не передаются — закрытый мэтчинг не видно.
        expect(getDictionaryWordStripState(word(1), 1)).toStrictEqual('current');
    });
});

describe('isDictionaryAttemptFinished', () => {
    it('is false only for an attempt in progress', () => {
        expect(isDictionaryAttemptFinished(VocabularyAttemptStatus.IN_PROGRESS)).toStrictEqual(false);
        expect(isDictionaryAttemptFinished(VocabularyAttemptStatus.PENDING_REVIEW)).toStrictEqual(true);
        expect(isDictionaryAttemptFinished(VocabularyAttemptStatus.COMPLETED)).toStrictEqual(true);
    });
});
