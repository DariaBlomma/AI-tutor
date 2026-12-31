import { useNavigate } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import type { CourseDetailViewProps } from '@/course/types';
import { LessonLessonItem } from '@/lesson/ui/base/LessonLessonItem/LessonLessonItem.tsx';

import styles from './CourseDetailView.module.scss';

// Страница курса из БД: список уроков в порядке sort_order. Кнопка «Добавить урок»
// ведёт на отдельную страницу конструктора (/lesson-editor/new?courseId=…) — секций
// много, в страницу курса форма не влезает.
export function CourseDetailView({ course }: CourseDetailViewProps) {
    const navigate = useNavigate();
    const isTeacher = AuthService.hasTeacherAccess();
    // Правка курса (в т.ч. добавление урока) — владельцу и админу; бэк это же проверяет.
    const canManage = isTeacher && AuthService.canManageResource(course.teacherId);

    return (
        <div className={styles.page}>
            <h1 className={styles.title}>{course.name}</h1>
            {canManage && (
                <button
                    type="button"
                    className={styles.addButton}
                    onClick={() => navigate({ to: '/lesson-editor/new', search: { courseId: course.id } })}
                >
                    Добавить урок
                </button>
            )}
            {course.lessons.length === 0 && (
                <p className={styles.empty}>В этом курсе пока нет уроков.</p>
            )}
            <div className={styles.lessons}>
                {course.lessons.map((lesson) => (
                    <LessonLessonItem key={lesson.id} lesson={lesson} />
                ))}
            </div>
        </div>
    );
}
