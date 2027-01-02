import { MOCK_TEACHER_DAY_DATE_LABEL, MOCK_TEACHER_DAY_LESSONS } from '@/teacher/data';
import type { TeacherDayLesson } from '@/teacher/types';

// Занятия на день: заглушка будущей выборки — пока возвращает мок
// (используется только под SHOW_TMP_DATA на главной учителя).
// При появлении API — заменить на запрос в teacher/services, формат данных уточнится.
export function useTeacherDayLessons() {
    const dateLabel = MOCK_TEACHER_DAY_DATE_LABEL;
    const lessons: TeacherDayLesson[] = MOCK_TEACHER_DAY_LESSONS;
    return { dateLabel, lessons };
}
