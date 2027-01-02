// Типы блока «Занятия на день» на главной учителя (моковая верстка, формат API пока неясен —
// поля заготовки уточнятся при появлении бэка).

// Статус занятия на день.
export enum TeacherDayLessonStatus {
    DONE = 'done',
    NO_SHOW = 'no_show',
    RESCHEDULED = 'rescheduled',
}

// Занятие на день.
export interface TeacherDayLesson {
    id: number;
    time: string; // «10:00»
    studentName: string;
    courseName: string; // «IELTS», «Business»
    level: string; // «B2», «C1»
    durationMinutes: number;
    price: number | null; // null — занятие не оплачивается (перенос)
    status: TeacherDayLessonStatus | null; // null — ещё не отмечено
    comment?: string; // пояснение из данных (причина пропуска, дата переноса)
}

// Итоги дня по статусам (для сводки сверху).
export interface TeacherDayLessonsSummary {
    doneCount: number;
    noShowCount: number;
    rescheduledCount: number;
}

// Что будет списано: проведённые + пропуски по вине ученика.
export interface TeacherDayLessonsBillable {
    count: number;
    total: number;
}

// Props: TeacherDayLessonsDateNav.
export interface TeacherDayLessonsDateNavProps {
    dateLabel: string;
    subLabel: string;
    prevDisabled: boolean;
    nextDisabled: boolean;
    onPrev: () => void;
    onNext: () => void;
}

// Props: TeacherDayLessonsSummary.
export interface TeacherDayLessonsSummaryProps {
    summary: TeacherDayLessonsSummary;
}

// Props: TeacherDayLessonCard.
export interface TeacherDayLessonCardProps {
    lesson: TeacherDayLesson;
    onStatusChange: (id: number, status: TeacherDayLessonStatus) => void;
}

// Props: TeacherDayLessonsFooter.
export interface TeacherDayLessonsFooterProps {
    totalValue: string;
    totalSub?: string;
    onApply: () => void;
}
