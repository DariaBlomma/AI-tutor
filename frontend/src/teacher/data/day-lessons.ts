import type { TeacherDayLesson } from '@/teacher/types';
import { TeacherDayLessonStatus } from '@/teacher/types';

// Мок «Занятия на день» — заглушка до появления API (используется под SHOW_TMP_DATA).
export const MOCK_TEACHER_DAY_LESSONS: TeacherDayLesson[] = [
    {
        id: 1,
        time: '10:00',
        studentName: 'Иван Петров',
        courseName: 'IELTS',
        level: 'B2',
        durationMinutes: 60,
        price: 1200,
        status: TeacherDayLessonStatus.DONE,
    },
    {
        id: 2,
        time: '12:00',
        studentName: 'Мария Сидорова',
        courseName: 'Business',
        level: 'C1',
        durationMinutes: 60,
        price: 1200,
        status: TeacherDayLessonStatus.NO_SHOW,
        comment: 'Ученица предупредила о пропуске менее чем за 12 часов — занятие оплачивается.',
    },
    {
        id: 3,
        time: '14:00',
        studentName: 'Алексей Смирнов',
        courseName: 'General',
        level: 'B1',
        durationMinutes: 60,
        price: null,
        status: TeacherDayLessonStatus.RESCHEDULED,
        comment: 'Перенесено на 3 января, 14:00. Не оплачивается.',
    },
    {
        id: 4,
        time: '16:00',
        studentName: 'Елена Козлова',
        courseName: 'IELTS',
        level: 'B2',
        durationMinutes: 60,
        price: 1200,
        status: null,
    },
];

export const MOCK_TEACHER_DAY_DATE_LABEL = 'Пятница, 1 января';

// Подписи и иконки статусов занятия — один источник для кнопок переключения.
export const TEACHER_DAY_LESSON_STATUS_META: Record<TeacherDayLessonStatus, { label: string; icon: string }> = {
    [TeacherDayLessonStatus.DONE]: { label: 'Проведено', icon: '✓' },
    [TeacherDayLessonStatus.NO_SHOW]: { label: 'Не явился', icon: '✗' },
    [TeacherDayLessonStatus.RESCHEDULED]: { label: 'Перенесено', icon: '↻' },
};

// Дефолтные пояснения под карточкой, когда данных нет (при «Проведено» пояснения не показываем).
export const TEACHER_DAY_LESSON_DEFAULT_COMMENTS: Record<TeacherDayLessonStatus, string | undefined> = {
    [TeacherDayLessonStatus.DONE]: undefined,
    [TeacherDayLessonStatus.NO_SHOW]: 'Пропуск по вине ученика — занятие оплачивается.',
    [TeacherDayLessonStatus.RESCHEDULED]: 'Перенесено на другую дату. Не оплачивается.',
};
