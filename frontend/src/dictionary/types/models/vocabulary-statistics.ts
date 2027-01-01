// История и статистика словаря у учителя (GET /api/vocabularies/{id}/statistics) — зеркалит
// com.aitutor.backend.dto.vocabulary.VocabularyStatistics*.
import type { StudentBrief } from '@/student/types';
import type { VocabularyScope } from './vocabulary';
import type { VocabularyAttemptStatus } from './vocabulary-attempt';

/** Строка тренировки в истории ученика; у «Произношения» до проверки учителя итогов нет. */
export interface VocabularyStatisticsAttempt {
    id: number;
    status: VocabularyAttemptStatus;
    /** Момент завершения тренировки (ISO). */
    completedAt: string;
    totalWords: number;
    /** null — «На проверке»: итог не подведён (сервер не сериализует null — на фронте это undefined). */
    correctWords: number | null;
    accuracyPercent: number | null;
}

/** Строка ученика месяца: итоги считаются по всему словарю и одинаковы в каждом месяце. */
export interface VocabularyStatisticsStudent {
    student: StudentBrief;
    /** Дни подряд с тренировкой по сроку (с разрывом — 0). */
    streak: number;
    /** Выучено слов (Box 5); от общего числа словаря — «Выучено N / M». */
    learnedWords: number;
    /** Σ правильных / Σ слов завершённых с итогом попыток; null — таких нет. */
    accuracyPercent: number | null;
    /** Тренировки месяца, от новых к старым. */
    attempts: VocabularyStatisticsAttempt[];
}

/** Месяц страницы статистики: только ученики с тренировками в этом месяце. */
export interface VocabularyStatisticsMonth {
    year: number;
    /** Номер месяца: 1–12. */
    month: number;
    students: VocabularyStatisticsStudent[];
}

/** История и статистика словаря: шапка, ученики с историей (опции фильтра) и месяцы от новых к старым. */
export interface VocabularyStatistics {
    id: number;
    title: string;
    scope: VocabularyScope;
    courseName: string;
    /** null — словарь без урока. */
    lessonTitle: string | null;
    wordCount: number;
    students: StudentBrief[];
    months: VocabularyStatisticsMonth[];
}

/** Фильтр страницы статистики — query-параметр GET /api/vocabularies/{id}/statistics. */
export interface VocabularyStatisticsQuery {
    studentId?: number;
}
