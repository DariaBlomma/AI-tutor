import { GapKind, GapStatus } from '@/grammar/types';
import {
    getGapStatus,
    getUsedBankWords,
    isGapAnswerCorrect,
    normalizeGapAnswer,
    parseGapText,
} from '@/grammar/utils';

describe('normalizeGapAnswer', () => {
    it('trims, lowercases and collapses whitespace', () => {
        expect(normalizeGapAnswer('  Fairy   Lights ')).toBe('fairy lights');
    });

    it('converts typographic apostrophes to plain ones', () => {
        expect(normalizeGapAnswer('doesn’t start')).toBe("doesn't start");
    });

    it('keeps inner spacing normalized for both sides of comparison', () => {
        expect(normalizeGapAnswer('does   not  start')).toBe('does not start');
    });
});

describe('isGapAnswerCorrect', () => {
    const gap = { id: 'v8', kind: GapKind.VERB, answers: ['does not start', "doesn't start"] };

    it('accepts any of the allowed answers with normalization', () => {
        expect(isGapAnswerCorrect(gap, "Doesn't  start")).toBe(true);
        expect(isGapAnswerCorrect(gap, 'does not start')).toBe(true);
    });

    it('rejects wrong and empty answers', () => {
        expect(isGapAnswerCorrect(gap, 'starts')).toBe(false);
        expect(isGapAnswerCorrect(gap, '   ')).toBe(false);
        expect(isGapAnswerCorrect(gap, '')).toBe(false);
    });
});

describe('getGapStatus', () => {
    const gap = { id: 'v1', kind: GapKind.VERB, answers: ['arrives'] };

    it('marks empty input as empty regardless of blur', () => {
        expect(getGapStatus(gap, '', false)).toBe(GapStatus.EMPTY);
        expect(getGapStatus(gap, '   ', true)).toBe(GapStatus.EMPTY);
    });

    it('marks correct input immediately while typing (onChange)', () => {
        expect(getGapStatus(gap, 'arrives', false)).toBe(GapStatus.CORRECT);
        expect(getGapStatus(gap, ' ARRIVES ', true)).toBe(GapStatus.CORRECT);
    });

    it('marks wrong input incorrect only after blur, pending before it', () => {
        expect(getGapStatus(gap, 'arrive', false)).toBe(GapStatus.PENDING);
        expect(getGapStatus(gap, 'arrive', true)).toBe(GapStatus.INCORRECT);
    });
});

describe('getUsedBankWords', () => {
    const gaps = [
        { id: 'b1', kind: GapKind.BANK, answers: ['artificial'] },
        { id: 'b2', kind: GapKind.BANK, answers: ['decorations'] },
        { id: 'v1', kind: GapKind.VERB, answers: ['arrives'] },
    ];

    it('returns normalized words correctly placed into bank gaps', () => {
        const used = getUsedBankWords(gaps, { b1: ' Artificial ', b2: 'fairy lights', v1: 'arrives' });
        expect(used).toStrictEqual(['artificial']);
    });

    it('does not strike a bank word typed into the wrong bank gap', () => {
        const used = getUsedBankWords(gaps, { b1: 'decorations' });
        expect(used).toStrictEqual([]);
    });
});

describe('parseGapText', () => {
    it('splits text into text and gap segments with hints', () => {
        const segments = parseGapText('It all {[v14|14. start]} with the {[b2|2]} tree.');
        expect(segments).toStrictEqual([
            { kind: 'text', value: 'It all ' },
            { kind: 'gap', gapId: 'v14', hint: '14. start' },
            { kind: 'text', value: ' with the ' },
            { kind: 'gap', gapId: 'b2', hint: '2' },
            { kind: 'text', value: ' tree.' },
        ]);
    });

    it('supports markers without hints and consecutive gaps', () => {
        const segments = parseGapText('{[b1|1]}{[b2|2]}!');
        expect(segments).toStrictEqual([
            { kind: 'gap', gapId: 'b1', hint: '1' },
            { kind: 'gap', gapId: 'b2', hint: '2' },
            { kind: 'text', value: '!' },
        ]);
    });

    it('returns a single text segment without markers', () => {
        expect(parseGapText('Just text.')).toStrictEqual([{ kind: 'text', value: 'Just text.' }]);
    });
});
