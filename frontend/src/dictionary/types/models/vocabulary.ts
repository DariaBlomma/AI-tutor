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

/** Строка словаря в теле создания/обновления: все три поля обязательны; id — правка существующей строки. */
export interface VocabularyWordInput {
    /** null — новое слово; иначе — правка записи с этим id (прогресс при ней сохраняется). */
    id?: number;
    word: string;
    transcription: string;
    translation: string;
}

/** Строка словаря в ответе. */
export interface VocabularyWordItem extends VocabularyWordInput {
    id: number;
    sortOrder: number;
}

/** Тело POST /api/vocabularies и PUT /api/vocabularies/{id}. */
export interface VocabularySavePayload {
    /** Пустое — автотитул на бэке («New words | дд.ММ.гггг» / «Pronunciation | …»). */
    title: string;
    scope: VocabularyScope;
    mode: VocabularyMode;
    /** Обязателен, если нет lessonId — иначе курс берётся из урока. */
    courseId?: number;
    lessonId?: number;
    /** Индивидуальному — ровно один ученик, общему — сколько угодно. */
    studentIds: number[];
    words: VocabularyWordInput[];
}

/** Словарь целиком (GET /api/vocabularies/{id}, ответы POST и PUT) — форма редактирования и страница просмотра. */
export interface VocabularyDetail {
    id: number;
    title: string;
    scope: VocabularyScope;
    mode: VocabularyMode;
    courseId: number;
    courseName: string;
    /** null — словарь без урока. */
    lessonId: number | null;
    lessonTitle: string | null;
    /** Автор словаря: правка доступна автору (админ может любой). */
    createdById: number;
    /** Назначенные ученики; у индивидуального — ровно один. */
    students: StudentBrief[];
    /** Строки по порядку. */
    words: VocabularyWordItem[];
}

/** Строка списка словарей (GET /api/vocabularies). */
export interface VocabularyListItem {
    id: number;
    title: string;
    scope: VocabularyScope;
    /** Вид словаря (новые слова / произношение) — признак кнопки проверки в строке. */
    mode: VocabularyMode;
    courseId: number;
    courseName: string;
    /** null — словарь без урока. */
    lessonId: number | null;
    lessonTitle: string | null;
    /** Автор словаря: правка доступна автору (админ может любой). */
    createdById: number;
    wordCount: number;
    /** Ученики учителя, которым словарь назначен (у индивидуального — ровно один). */
    students: StudentBrief[];
    /** Свои ученики, чьи попытки «Произношения» ждут проверки — признак кнопки проверки. */
    pendingReviewStudentIds: number[];
}

/** Часть строки списка словарей, по которой строятся чипы: общая для строки учителя и ученика. */
export type DictionaryChipSource = Pick<VocabularyListItem, 'scope' | 'courseName' | 'lessonId' | 'lessonTitle'>;

/** Фильтры списка словарей — query-параметры GET /api/vocabularies; все опциональны. */
export interface VocabularyListQuery {
    scope?: VocabularyScope;
    mode?: VocabularyMode;
    courseId?: number;
    studentId?: number;
}

/** Строка списка словарей ученика (GET /api/student/vocabularies): словарь, число слов и streak. */
export interface StudentVocabularyListItem {
    id: number;
    title: string;
    scope: VocabularyScope;
    courseId: number;
    courseName: string;
    /** null — словарь без урока. */
    lessonId: number | null;
    lessonTitle: string | null;
    wordCount: number;
    /** Дни подряд с тренировкой по сроку (с разрывом — 0). */
    streak: number;
    /** Слова с наступившим сроком: 0 — на сегодня всё, следующее повторение завтра. */
    dueWordsCount: number;
    /** Незаконченная попытка — её и продолжаем; null — незаконченной нет. */
    activeAttemptId: number | null;
}

/** Фильтры списка словарей ученика — query-параметры GET /api/student/vocabularies; опциональны. */
export interface StudentVocabularyListQuery {
    courseId?: number;
    scope?: VocabularyScope;
    mode?: VocabularyMode;
}
