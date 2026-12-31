// Словари: DTO с бэка (зеркалят Java-DTO и enum пакета vocabulary) и параметры запроса списка.
import type { StudentBrief } from '@/student/types';

/** Зеркалит com.aitutor.backend.enums.VocabularyMode — как проходится словарь.
 *  Не зависит от VocabularyScope. */
export enum VocabularyMode {
    NEW_WORDS = 'NEW_WORDS',
    PRONUNCIATION = 'PRONUNCIATION',
}

/** Зеркалит com.aitutor.backend.enums.VocabularyScope — для кого словарь.
 *  SHARED — общий: виден всем учителям, назначается любому числу учеников;
 *  INDIVIDUAL — ровно один ученик, виден только автору. */
export enum VocabularyScope {
    SHARED = 'SHARED',
    INDIVIDUAL = 'INDIVIDUAL',
}

/** Пейлоад сохранения словариков со страницы урока (строки — уже разбитые по строкам тексты):
 *  одно сохранение создаёт до двух индивидуальных словарей выбранного ученика. */
export interface CreateVocabulariesPayload {
    lessonId: number;
    studentId: number;
    /** Строки блока «Новые слова» (каждая строка textarea — элемент). */
    newWords: string[];
    /** Строки блока «Произношение». */
    pronunciations: string[];
}

/** Ответ бэка после создания словарика со страницы урока. */
export interface VocabularyCreated {
    id: number;
    mode: VocabularyMode;
    title: string;
}

/** Строка списка словарей (GET /api/vocabularies). */
export interface VocabularyListItem {
    id: number;
    title: string;
    scope: VocabularyScope;
    courseId: number;
    courseName: string;
    /** null — словарь без урока. */
    lessonId: number | null;
    lessonTitle: string | null;
    wordCount: number;
    /** Скольким ученикам учителя словарь назначен. */
    studentCount: number;
    /** Единственный ученик индивидуального словаря; у общего — null. */
    student: StudentBrief | null;
}

/** Фильтры списка словарей — query-параметры GET /api/vocabularies; все опциональны. */
export interface VocabularyListQuery {
    scope?: VocabularyScope;
    courseId?: number;
    studentId?: number;
}
