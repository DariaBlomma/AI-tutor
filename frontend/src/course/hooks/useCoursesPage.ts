import { useCallback, useEffect, useState } from 'react';

import { extractErrorMessage } from '@/core/api/utils/errors';
import { CourseCatalogService } from '@/course/services/CourseCatalogService.ts';
import type { CourseCatalogCourse } from '@/course/types';
import { CoursesService } from '@/teacher/services';

export interface UseCoursesPageResult {
    courses: CourseCatalogCourse[];
    isLoading: boolean;
    error: string | null;
    /** Курс в открытой форме (null + isFormOpen — режим создания). */
    formCourse: CourseCatalogCourse | null;
    isFormOpen: boolean;
    /** Курс в подтверждении удаления. */
    deletingCourse: CourseCatalogCourse | null;
    openCreateForm: () => void;
    openEditForm: (course: CourseCatalogCourse) => void;
    closeForm: () => void;
    requestDelete: (course: CourseCatalogCourse) => void;
    cancelDelete: () => void;
    /** Сохранение формы готово: перечитать каталог и закрыть форму. */
    handleFormSaved: () => Promise<void>;
    confirmDelete: () => Promise<void>;
    isDeleting: boolean;
}

/**
 * Страница «Курсы»: каталог (GET /api/catalog/courses) + CRUD курса учителя.
 * После создания/редактирования/удаления каталог перечитывается — состав уроков
 * приходит только из /catalog, а studentIds живут в /courses.
 */
export function useCoursesPage(): UseCoursesPageResult {
    const [courses, setCourses] = useState<CourseCatalogCourse[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [formCourse, setFormCourse] = useState<CourseCatalogCourse | null>(null);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [deletingCourse, setDeletingCourse] = useState<CourseCatalogCourse | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const loadCourses = useCallback(async () => {
        setIsLoading(true);
        try {
            const data = await CourseCatalogService.getCatalog();
            setCourses(data);
            setError(null);
        } catch (e) {
            setError(extractErrorMessage(e as Error));
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadCourses();
    }, [loadCourses]);

    const openCreateForm = useCallback(() => {
        setFormCourse(null);
        setIsFormOpen(true);
    }, []);

    const openEditForm = useCallback((course: CourseCatalogCourse) => {
        setFormCourse(course);
        setIsFormOpen(true);
    }, []);

    const closeForm = useCallback(() => {
        setIsFormOpen(false);
        setFormCourse(null);
    }, []);

    const handleFormSaved = useCallback(async () => {
        setIsFormOpen(false);
        setFormCourse(null);
        await loadCourses();
    }, [loadCourses]);

    const requestDelete = useCallback((course: CourseCatalogCourse) => {
        setDeletingCourse(course);
    }, []);

    const cancelDelete = useCallback(() => {
        setDeletingCourse(null);
    }, []);

    const confirmDelete = useCallback(async () => {
        if (!deletingCourse) return;
        setIsDeleting(true);
        try {
            await CoursesService.deleteCourse(deletingCourse.id);
            setDeletingCourse(null);
            await loadCourses();
        } catch (e) {
            setError(extractErrorMessage(e as Error));
            setDeletingCourse(null);
        } finally {
            setIsDeleting(false);
        }
    }, [deletingCourse, loadCourses]);

    return {
        courses,
        isLoading,
        error,
        formCourse,
        isFormOpen,
        deletingCourse,
        openCreateForm,
        openEditForm,
        closeForm,
        requestDelete,
        cancelDelete,
        handleFormSaved,
        confirmDelete,
        isDeleting,
    };
}
