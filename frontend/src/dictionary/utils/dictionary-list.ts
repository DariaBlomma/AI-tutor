import { VocabularyScope } from '@/dictionary/types';
import type { DictionaryChipSource, VocabularyListQuery } from '@/dictionary/types';
import type { StudentBrief } from '@/student/types';
import { studentDisplayName } from '@/shared/utils';
import { INDIVIDUAL_DICTIONARY_CHIP } from './vocabulary-scope.ts';

/** Надпись в колонке учеников у словаря без назначений. */
export const DICTIONARY_UNASSIGNED_LABEL = 'Не назначен';

const EMPTY_TEXT = {
    all: 'Пока нет словарей.',
    filtered: 'По этим фильтрам словарей нет.',
};

/** Есть ли хоть один фильтр списка (учителя или ученика). */
export function hasDictionaryFilters(filters: VocabularyListQuery): boolean {
    return filters.scope !== undefined || filters.courseId !== undefined || filters.studentId !== undefined;
}

/** Текст пустого состояния (списки учителя и ученика): без фильтров — «пока нет», с фильтрами — «не найдено». */
export function getDictionaryEmptyText(filters: VocabularyListQuery): string {
    return hasDictionaryFilters(filters) ? EMPTY_TEXT.filtered : EMPTY_TEXT.all;
}

/** Чипы под названием (строки учителя и ученика): курс и урок (если есть) — у каждого словаря; индивидуальному первым добавляется «Индивидуальный». */
export function getDictionaryChips(item: DictionaryChipSource): string[] {
    const place = [item.courseName, ...(item.lessonTitle ? [item.lessonTitle] : [])];
    if (item.scope === VocabularyScope.INDIVIDUAL) {
        return [INDIVIDUAL_DICTIONARY_CHIP, ...place];
    }
    return place;
}

/** Колонка «Ученики»: все назначенные ученики через запятую (у индивидуального — один); без назначений — «Не назначен». */
export function formatDictionaryStudents(students: ReadonlyArray<StudentBrief>): string {
    if (students.length === 0) {
        return DICTIONARY_UNASSIGNED_LABEL;
    }
    return students.map(studentDisplayName).join(', ');
}
