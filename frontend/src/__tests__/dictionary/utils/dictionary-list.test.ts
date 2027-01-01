import { fakeStudentBrief, fakeStudentVocabularyListItem, fakeVocabularyListItem, fakeVocabularyStudent } from '@/__tests__/fakeData';
import { VocabularyScope } from '@/dictionary/types';
import {
    formatDictionaryStudents,
    getDictionaryChips,
    getDictionaryEmptyText,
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

    it('returns the filtered empty text for the student list course filter', () => {
        expect(getDictionaryEmptyText({ courseId: 5 })).toStrictEqual('По этим фильтрам словарей нет.');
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

    it('returns the same chips for the student list item', () => {
        expect(getDictionaryChips(fakeStudentVocabularyListItem))
            .toStrictEqual(['A2 Elementary', 'Lesson 5: Food']);
        expect(getDictionaryChips({ ...fakeStudentVocabularyListItem, scope: VocabularyScope.INDIVIDUAL }))
            .toStrictEqual(['Индивидуальный', 'A2 Elementary', 'Lesson 5: Food']);
    });
});

describe('formatDictionaryStudents', () => {
    it('lists all assigned students by name, comma-separated', () => {
        expect(formatDictionaryStudents([fakeVocabularyStudent, fakeStudentBrief]))
            .toStrictEqual('Karina Ivanova, Анна Петрова');
    });

    it('shows a single student for an individual dictionary', () => {
        expect(formatDictionaryStudents([fakeVocabularyStudent])).toStrictEqual('Karina Ivanova');
    });

    it('names unassigned dictionaries', () => {
        expect(formatDictionaryStudents([])).toStrictEqual('Не назначен');
    });
});
