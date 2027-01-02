import type { TeacherDayLesson, TeacherDayLessonsBillable, TeacherDayLessonsSummary } from '@/teacher/types';
import { TeacherDayLessonStatus } from '@/teacher/types';
import { TEACHER_DAY_LESSON_DEFAULT_COMMENTS } from '@/teacher/data';

const RUB_FORMATTER = new Intl.NumberFormat('ru-RU');

// Цена занятия к отображению: «1 200 ₽» или «—», если не оплачивается.
export function formatDayLessonPrice(price: number | null): string {
    return price != null ? `${RUB_FORMATTER.format(price)} ₽` : '—';
}

// Действующая цена карточки: перенесённое занятие не оплачивается.
export function getDayLessonPrice(lesson: TeacherDayLesson): number | null {
    return lesson.status === TeacherDayLessonStatus.RESCHEDULED ? null : lesson.price;
}

// Пояснение под карточкой: комментарий из данных либо дефолтный по статусу;
// «Проведено» и неотмеченные занятия — без пояснения.
export function getDayLessonComment(lesson: TeacherDayLesson): string | undefined {
    if (lesson.status === null || lesson.status === TeacherDayLessonStatus.DONE) return undefined;
    return lesson.comment ?? TEACHER_DAY_LESSON_DEFAULT_COMMENTS[lesson.status];
}

// Итоги дня по статусам.
export function getDayLessonsSummary(lessons: TeacherDayLesson[]): TeacherDayLessonsSummary {
    return {
        doneCount: lessons.filter((lesson) => lesson.status === TeacherDayLessonStatus.DONE).length,
        noShowCount: lessons.filter((lesson) => lesson.status === TeacherDayLessonStatus.NO_SHOW).length,
        rescheduledCount: lessons.filter((lesson) => lesson.status === TeacherDayLessonStatus.RESCHEDULED).length,
    };
}

// Что будет списано: проведённые занятия и пропуски по вине ученика (переносы — нет).
export function getDayLessonsBillable(lessons: TeacherDayLesson[]): TeacherDayLessonsBillable {
    const billable = lessons.filter(
        (lesson) =>
            lesson.status === TeacherDayLessonStatus.DONE ||
            lesson.status === TeacherDayLessonStatus.NO_SHOW,
    );
    return {
        count: billable.length,
        total: billable.reduce((sum, lesson) => sum + (lesson.price ?? 0), 0),
    };
}

// Расшифровка под итогом: «2 занятия × 1 200 ₽»; нет отмеченных — без строки.
export function getDayLessonsBillableLabel(lessons: TeacherDayLesson[]): string | undefined {
    const { count, total } = getDayLessonsBillable(lessons);
    if (count === 0) return undefined;
    return `${pluralizeLessons(count)} × ${formatDayLessonPrice(total)}`;
}

// Подпись под датой: «4 занятия · 2 отмечено».
export function getDayLessonsSubLabel(lessons: TeacherDayLesson[]): string {
    const marked = lessons.filter((lesson) => lesson.status != null).length;
    return `${pluralizeLessons(lessons.length)} · ${marked} отмечено`;
}

// Русское склонение слова «занятие»: 1 занятие / 2–4 занятия / 5+ занятий.
function pluralizeLessons(count: number): string {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) return `${count} занятие`;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return `${count} занятия`;
    return `${count} занятий`;
}
