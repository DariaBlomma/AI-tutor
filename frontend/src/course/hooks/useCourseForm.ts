import { useCallback, useRef, useState } from 'react';

import { extractErrorMessage } from '@/core/api/utils/errors';
import { CoursesService } from '@/teacher/services';
import type { CourseCatalogCourse, CourseFormValues } from '@/course/types';

export interface UseCourseFormResult {
    name: string;
    studentIds: number[];
    setName: (name: string) => void;
    setStudentIds: (ids: number[]) => void;
    /** Ошибка формы: валидация имени или ответ бэка (например, занятое название). */
    error: string | null;
    isSubmitting: boolean;
    /** Сохранить курс; true — успех (родитель перечитывает каталог). */
    submit: () => Promise<boolean>;
    /** Открытие формы: курс из каталога (редактирование) или null (создание). */
    open: (course: CourseCatalogCourse | null) => void;
}

/**
 * Состояние формы курса (создание/редактирование). Привязка учеников в каталоге
 * отсутствует — при редактировании она догружается из GET /api/courses/{id}.
 */
export function useCourseForm(): UseCourseFormResult {
    const [name, setName] = useState('');
    const [studentIds, setStudentIds] = useState<number[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Курс — вне стейта: submit не зависит от него и стабилен между рендерами.
    const courseRef = useRef<CourseCatalogCourse | null>(null);
    // Счётчик открытий: ответ догрузки устаревшего курса не затирает данные нового.
    const openSeqRef = useRef(0);

    const open = useCallback((course: CourseCatalogCourse | null) => {
        courseRef.current = course;
        const seq = ++openSeqRef.current;
        setName(course?.name ?? '');
        setStudentIds([]);
        setError(null);

        if (!course) return;
        CoursesService.getCourse(course.id)
            .then((detail) => {
                if (openSeqRef.current !== seq) return;
                setName(detail.name);
                setStudentIds(detail.studentIds ?? []);
            })
            .catch(() => {
                // Привязка не догрузилась — форма остаётся с именем из каталога и пустым списком.
            });
    }, []);

    const submit = useCallback(async (): Promise<boolean> => {
        const trimmed = name.trim();
        if (!trimmed) {
            setError('Название курса обязательно');
            return false;
        }
        setIsSubmitting(true);
        try {
            const payload: CourseFormValues = { name: trimmed, studentIds };
            if (courseRef.current) {
                await CoursesService.updateCourse(courseRef.current.id, payload);
            } else {
                await CoursesService.createCourse(payload);
            }
            return true;
        } catch (e) {
            setError(extractErrorMessage(e as Error));
            return false;
        } finally {
            setIsSubmitting(false);
        }
    }, [name, studentIds]);

    return { name, studentIds, setName, setStudentIds, error, isSubmitting, submit, open };
}
