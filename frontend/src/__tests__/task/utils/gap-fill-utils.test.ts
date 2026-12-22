import { buildGapFillNumberedText, parseGapFillLines, parseWordBank, validateGapFillPromptLine } from '@/task/utils/gap-fill-utils';
import { fakeGapFillFormState } from '@/__tests__/fakeData';

describe('parseGapFillLines', () => {
    it('strips numbering and drops empty lines', () => {
        expect(parseGapFillLines('1. I ___ to school\n2) He ___ a dinner\n\n3. We ___ late'))
            .toStrictEqual(['I ___ to school', 'He ___ a dinner', 'We ___ late']);
    });

    it('keeps lines without numbering as is', () => {
        expect(parseGapFillLines('I ___ to school')).toStrictEqual(['I ___ to school']);
    });

    it('returns empty array for blank input', () => {
        expect(parseGapFillLines('')).toStrictEqual([]);
        expect(parseGapFillLines('\n  \n')).toStrictEqual([]);
    });
});

describe('buildGapFillNumberedText', () => {
    it('numbers lines from one and joins with newlines', () => {
        expect(buildGapFillNumberedText(['I ___ to school', 'He ___ a dinner']))
            .toStrictEqual('1. I ___ to school\n2. He ___ a dinner');
    });

    it('drops empty lines and does not number them', () => {
        expect(buildGapFillNumberedText(['I ___ to school', '', 'He ___ a dinner']))
            .toStrictEqual('1. I ___ to school\n2. He ___ a dinner');
    });

    it('returns empty string for empty input', () => {
        expect(buildGapFillNumberedText([])).toStrictEqual('');
    });
});

describe('parseWordBank', () => {
    it('splits by comma and trims words', () => {
        expect(parseWordBank(' go , went ,  gone')).toStrictEqual(['go', 'went', 'gone']);
    });

    it('drops empty entries', () => {
        expect(parseWordBank('go,,went,')).toStrictEqual(['go', 'went']);
    });

    it('returns empty array for blank input', () => {
        expect(parseWordBank('')).toStrictEqual([]);
        expect(parseWordBank('  ,  ')).toStrictEqual([]);
    });
});

describe('validateGapFillPromptLine', () => {
    it('returns null for a line with a gap', () => {
        expect(validateGapFillPromptLine('I ___ to school', 'word_bank')).toBeNull();
        expect(validateGapFillPromptLine('I ___ to school (go)', 'hints_in_text')).toBeNull();
    });

    it('rejects a line without the gap mark', () => {
        expect(validateGapFillPromptLine('I go to school', 'word_bank'))
            .toStrictEqual('В предложении нет пропуска «___»');
    });

    it('rejects hints in brackets in word bank mode', () => {
        expect(validateGapFillPromptLine('I ___ to school (go)', 'word_bank'))
            .toStrictEqual('В режиме банка слов уберите подсказку из скобок');
    });
});

describe('gap fill form state fixture', () => {
    it('fake has mode word_bank and aligned sentence and answer lines', () => {
        const { gapFillMode, gapFillSentences, gapFillAnswers } = fakeGapFillFormState;
        expect(gapFillMode).toStrictEqual('word_bank');
        expect(parseGapFillLines(gapFillSentences).length).toStrictEqual(parseGapFillLines(gapFillAnswers).length);
    });
});
