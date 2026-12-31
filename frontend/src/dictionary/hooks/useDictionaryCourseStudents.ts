import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { CoursesService } from '@/teacher/services';
import { useStudentSelectOptions } from '@/teacher/hooks';
import type { UseDictionaryCourseStudentsResult } from '@/dictionary/types';

/**
 * Опции учеников выбранного курса для форм словарей: назначить словарь можно только ученику,
 * состоящему в курсе (course_students; на бэке это же проверяет VocabularyService). studentIds
 * курса — из GET /api/courses/{id} (как в форме курса), имена — из списка своих учеников.
 * Без выбранного курса опций нет — сначала выберите курс.
 */
export function useDictionaryCourseStudents(courseId: string): UseDictionaryCourseStudentsResult {
    const { options: studentOptions, isLoading: isStudentsLoading } = useStudentSelectOptions();
    const { data: course, isLoading: isCourseLoading } = useQuery({
        queryKey: ['dictionary', 'course-students', courseId],
        queryFn: () => CoursesService.getCourse(Number(courseId)),
        enabled: courseId !== '',
    });

    const options = useMemo(() => {
        const courseStudentIds = course?.studentIds;
        if (!courseStudentIds || courseStudentIds.length === 0) {
            return [];
        }
        const inCourse = new Set(courseStudentIds);
        return studentOptions.filter((option) => inCourse.has(Number(option.value)));
    }, [course, studentOptions]);

    return { options, isLoading: isStudentsLoading || isCourseLoading };
}
