import { useState } from 'react';
import { useRouter } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import type { CourseDetailViewProps } from '@/course/types';
import { LessonLessonItem } from '@/lesson/ui/base/LessonLessonItem/LessonLessonItem.tsx';
import { LessonCreateForm } from '@/lesson/ui/widgets/LessonCreateForm/LessonCreateForm.tsx';

import styles from './CourseDetailView.module.scss';

// Страница курса из БД: список уроков в порядке sort_order. Для учителя — форма
// добавления урока (уровни, темы, типы — как у задания); форма урока — модуль lesson.
export function CourseDetailView({ course }: CourseDetailViewProps) {
    const router = useRouter();
    const isTeacher = AuthService.hasTeacherAccess();
    const [isFormOpen, setFormOpen] = useState(false);

    const handleCreated = () => {
        router.invalidate();
    };

    return (
        <div className={styles.page}>
            <h1 className={styles.title}>{course.name}</h1>
            {isTeacher && (
                <button type="button" className={styles.addButton} onClick={() => setFormOpen((open) => !open)}>
                    {isFormOpen ? 'Скрыть форму' : 'Добавить урок'}
                </button>
            )}
            {isTeacher && isFormOpen && (
                <LessonCreateForm courseId={course.id} onCreated={handleCreated} />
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
