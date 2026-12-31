import { DictionaryStudentColumn, VocabularyScope } from '@/dictionary/types';
import type { VocabularyListItem, VocabularyListQuery } from '@/dictionary/types';
import { INDIVIDUAL_DICTIONARY_CHIP } from './vocabulary-scope.ts';

/** Заголовок колонки про учеников по её режиму. */
export const DICTIONARY_STUDENT_COLUMN_LABELS: Record<DictionaryStudentColumn, string> = {
    [DictionaryStudentColumn.ASSIGNED]: 'Назначено ученикам',
    [DictionaryStudentColumn.STUDENT]: 'Ученик',
};

const EMPTY_TEXT = {
    all: 'Пока нет словарей.',
    filtered: 'По этим фильтрам словарей нет.',
};

/** Есть ли хоть один фильтр списка. */
export function hasDictionaryFilters(filters: VocabularyListQuery): boolean {
    return filters.scope !== undefined || filters.courseId !== undefined || filters.studentId !== undefined;
}

/** Текст пустого состояния: без фильтров — «пока нет», с фильтрами — «не найдено». */
export function getDictionaryEmptyText(filters: VocabularyListQuery): string {
    return hasDictionaryFilters(filters) ? EMPTY_TEXT.filtered : EMPTY_TEXT.all;
}

/**
 * Какая колонка про учеников показывается в таблице:
 * список общих без выбранного ученика — счётчик назначенных; при выбранном ученике счётчик скрыт.
 * В списках, где бывают индивидуальные словари («Все», «Индивидуальные»), колонка «Ученик»
 * показывается всегда — имя ученика должно быть видно в любом режиме.
 */
export function getDictionaryStudentColumn(filters: VocabularyListQuery): DictionaryStudentColumn | null {
    if (filters.scope === VocabularyScope.SHARED) {
        return filters.studentId !== undefined ? null : DictionaryStudentColumn.ASSIGNED;
    }
    return DictionaryStudentColumn.STUDENT;
}

/** Чипы под названием: курс и урок (если есть) — у каждого словаря; индивидуальному первым добавляется «Индивидуальный». */
export function getDictionaryChips(item: VocabularyListItem): string[] {
    const place = [item.courseName, ...(item.lessonTitle ? [item.lessonTitle] : [])];
    if (item.scope === VocabularyScope.INDIVIDUAL) {
        return [INDIVIDUAL_DICTIONARY_CHIP, ...place];
    }
    return place;
}

/** Русское слово после числа: 1 ученик, 2 ученика, 5 учеников, 21 ученик, 111 учеников. */
function studentWord(count: number): string {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) return 'ученик';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'ученика';
    return 'учеников';
}

/** Подпись колонки «Назначено ученикам»: «Не назначен», «1 ученик», «3 ученика», «8 учеников». */
export function formatStudentCount(count: number): string {
    if (count === 0) return 'Не назначен';
    return `${count} ${studentWord(count)}`;
}
