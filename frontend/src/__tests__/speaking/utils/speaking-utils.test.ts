import { validateSpeakingScore } from '@/speaking/utils';

describe('validateSpeakingScore', () => {
    it('accepts an integer within the max score', () => {
        expect(validateSpeakingScore('4', 4)).toStrictEqual(null);
        expect(validateSpeakingScore('0', 5)).toStrictEqual(null);
    });

    it('trims whitespace around the value', () => {
        expect(validateSpeakingScore(' 3 ', 5)).toStrictEqual(null);
    });

    it('requires a value', () => {
        expect(validateSpeakingScore('', 5)).toStrictEqual('Выставьте баллы');
        expect(validateSpeakingScore('   ', 5)).toStrictEqual('Выставьте баллы');
    });

    it('rejects non-integer input', () => {
        expect(validateSpeakingScore('abc', 5)).toStrictEqual('Баллы — целое число от 0 до максимума задания');
        expect(validateSpeakingScore('3.5', 5)).toStrictEqual('Баллы — целое число от 0 до максимума задания');
    });

    it('rejects negative values', () => {
        expect(validateSpeakingScore('-1', 5)).toStrictEqual('Баллы не могут быть меньше 0');
    });

    it('rejects values above the max score', () => {
        expect(validateSpeakingScore('5', 4)).toStrictEqual('Баллы не могут быть больше максимума задания (4)');
    });

    it('has no upper bound when max score is unknown', () => {
        expect(validateSpeakingScore('10', null)).toStrictEqual(null);
    });
});
