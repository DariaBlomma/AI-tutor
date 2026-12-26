import { describe, expect, it } from 'vitest';
import { parseStudentSearchParam } from '@/reports/utils/parseStudentSearchParam';

describe('parseStudentSearchParam', () => {
    it('возвращает id ученика для корректного значения', () => {
        expect(parseStudentSearchParam('3')).toBe(3);
        expect(parseStudentSearchParam(' 42 ')).toBe(42);
    });

    it('возвращает undefined для отсутствующего параметра', () => {
        expect(parseStudentSearchParam(undefined)).toBeUndefined();
    });

    it('возвращает undefined для пустой и нечисловой строки', () => {
        expect(parseStudentSearchParam('')).toBeUndefined();
        expect(parseStudentSearchParam('   ')).toBeUndefined();
        expect(parseStudentSearchParam('abc')).toBeUndefined();
    });

    it('возвращает undefined для нецелых и неположительных чисел', () => {
        expect(parseStudentSearchParam('3.5')).toBeUndefined();
        expect(parseStudentSearchParam('0')).toBeUndefined();
        expect(parseStudentSearchParam('-1')).toBeUndefined();
    });

    it('принимает уже разобранный числовой student (исходящий search при navigate)', () => {
        expect(parseStudentSearchParam(3)).toBe(3);
    });

    it('возвращает undefined для прочих нестроковых типов (подмена в адресной строке)', () => {
        expect(parseStudentSearchParam(null)).toBeUndefined();
        expect(parseStudentSearchParam(['3'])).toBeUndefined();
    });
});
