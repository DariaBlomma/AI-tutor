import { idToSelectValue, selectValueToId } from '@/shared/utils/select-value.ts';

describe('idToSelectValue', () => {
    it('converts an id to its string value', () => {
        expect(idToSelectValue(7)).toStrictEqual('7');
    });

    it('converts a missing id to the empty (nothing selected) value', () => {
        expect(idToSelectValue(undefined)).toStrictEqual('');
        expect(idToSelectValue(null)).toStrictEqual('');
    });
});

describe('selectValueToId', () => {
    it('converts a selected string value to a number', () => {
        expect(selectValueToId('7')).toStrictEqual(7);
    });

    it('converts the cleared value to undefined', () => {
        expect(selectValueToId('')).toStrictEqual(undefined);
    });
});
