import { parseIdSearchParam } from '@/shared/utils/parseIdSearchParam.ts';

describe('parseIdSearchParam', () => {
    it('parses a positive integer id from a string', () => {
        expect(parseIdSearchParam('7')).toStrictEqual(7);
        expect(parseIdSearchParam(' 7 ')).toStrictEqual(7);
    });

    it('accepts an already parsed number (validateSearch runs on outgoing search too)', () => {
        expect(parseIdSearchParam(7)).toStrictEqual(7);
    });

    it('drops zero, negative, fractional and non-numeric values', () => {
        expect(parseIdSearchParam('0')).toStrictEqual(undefined);
        expect(parseIdSearchParam('-3')).toStrictEqual(undefined);
        expect(parseIdSearchParam('2.5')).toStrictEqual(undefined);
        expect(parseIdSearchParam('abc')).toStrictEqual(undefined);
    });

    it('drops empty and missing values', () => {
        expect(parseIdSearchParam('')).toStrictEqual(undefined);
        expect(parseIdSearchParam('   ')).toStrictEqual(undefined);
        expect(parseIdSearchParam(undefined)).toStrictEqual(undefined);
        expect(parseIdSearchParam(null)).toStrictEqual(undefined);
        expect(parseIdSearchParam({ id: 7 })).toStrictEqual(undefined);
    });
});
