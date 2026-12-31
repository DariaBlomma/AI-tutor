import { fakeVocabularyListItem } from '@/__tests__/fakeData';
import { DictionaryStudentColumn, VocabularyScope } from '@/dictionary/types';
import {
    formatStudentCount,
    getDictionaryChips,
    getDictionaryEmptyText,
    getDictionaryStudentColumn,
    hasDictionaryFilters,
} from '@/dictionary/utils';

describe('hasDictionaryFilters', () => {
    it('returns false when no filter is set', () => {
        expect(hasDictionaryFilters({})).toStrictEqual(false);
    });

    it('returns true for each single filter', () => {
        expect(hasDictionaryFilters({ scope: VocabularyScope.SHARED })).toStrictEqual(true);
        expect(hasDictionaryFilters({ courseId: 5 })).toStrictEqual(true);
        expect(hasDictionaryFilters({ studentId: 7 })).toStrictEqual(true);
    });
});

describe('getDictionaryEmptyText', () => {
    it('returns the generic empty text without filters', () => {
        expect(getDictionaryEmptyText({})).toStrictEqual('Пока нет словарей.');
    });

    it('returns the filtered empty text when a filter is set', () => {
        expect(getDictionaryEmptyText({ scope: VocabularyScope.SHARED })).toStrictEqual('По этим фильтрам словарей нет.');
    });
});

describe('getDictionaryStudentColumn', () => {
    it('shows assigned count for the shared list', () => {
        expect(getDictionaryStudentColumn({ scope: VocabularyScope.SHARED }))
            .toStrictEqual(DictionaryStudentColumn.ASSIGNED);
    });

    it('hides the assigned count when a student is selected in the shared list', () => {
        expect(getDictionaryStudentColumn({ scope: VocabularyScope.SHARED, studentId: 7 })).toStrictEqual(null);
    });

    it('shows the student column for the individual list, even with a selected student', () => {
        expect(getDictionaryStudentColumn({ scope: VocabularyScope.INDIVIDUAL }))
            .toStrictEqual(DictionaryStudentColumn.STUDENT);
        expect(getDictionaryStudentColumn({ scope: VocabularyScope.INDIVIDUAL, studentId: 7 }))
            .toStrictEqual(DictionaryStudentColumn.STUDENT);
    });

    it('shows the student column for the all list and course-only filtering', () => {
        expect(getDictionaryStudentColumn({})).toStrictEqual(DictionaryStudentColumn.STUDENT);
        expect(getDictionaryStudentColumn({ courseId: 5 })).toStrictEqual(DictionaryStudentColumn.STUDENT);
        expect(getDictionaryStudentColumn({ studentId: 7 })).toStrictEqual(DictionaryStudentColumn.STUDENT);
    });
});

describe('getDictionaryChips', () => {
    it('returns course and lesson chips for a shared dictionary with a lesson', () => {
        expect(getDictionaryChips(fakeVocabularyListItem))
            .toStrictEqual(['A2 Elementary', 'Lesson 5: Food']);
    });

    it('returns only the course chip for a shared dictionary without a lesson', () => {
        expect(getDictionaryChips({ ...fakeVocabularyListItem, lessonId: null, lessonTitle: null }))
            .toStrictEqual(['A2 Elementary']);
    });

    it('puts the individual chip first and keeps course and lesson chips', () => {
        expect(getDictionaryChips({ ...fakeVocabularyListItem, scope: VocabularyScope.INDIVIDUAL }))
            .toStrictEqual(['Индивидуальный', 'A2 Elementary', 'Lesson 5: Food']);
    });
});

describe('formatStudentCount', () => {
    it('names unassigned dictionaries', () => {
        expect(formatStudentCount(0)).toStrictEqual('Не назначен');
    });

    it('uses the singular for one student', () => {
        expect(formatStudentCount(1)).toStrictEqual('1 ученик');
        expect(formatStudentCount(21)).toStrictEqual('21 ученик');
    });

    it('uses the paucal for two to four students', () => {
        expect(formatStudentCount(2)).toStrictEqual('2 ученика');
        expect(formatStudentCount(3)).toStrictEqual('3 ученика');
        expect(formatStudentCount(24)).toStrictEqual('24 ученика');
    });

    it('uses the plural for the rest, including 11 to 14', () => {
        expect(formatStudentCount(5)).toStrictEqual('5 учеников');
        expect(formatStudentCount(8)).toStrictEqual('8 учеников');
        expect(formatStudentCount(12)).toStrictEqual('12 учеников');
        expect(formatStudentCount(111)).toStrictEqual('111 учеников');
    });
});
