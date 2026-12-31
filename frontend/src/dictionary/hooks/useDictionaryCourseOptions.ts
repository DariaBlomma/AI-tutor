import { useMemo } from 'react';

import { useCourseCatalog } from '@/course/hooks';
import type { UseDictionaryCourseOptionsResult } from '@/dictionary/types';

/**
 * Опции селекта «Курс» в фильтрах списков словарей — из общего каталога (GET /api/catalog/courses):
 * учителю каталог отдаёт все курсы (каталог и общие словари видят все учителя), ученику — только
 * курсы, к которым он привязан.
 */
export function useDictionaryCourseOptions(): UseDictionaryCourseOptionsResult {
    const { courses } = useCourseCatalog();

    const options = useMemo(
        () => courses.map((course) => ({ value: String(course.id), label: course.name })),
        [courses],
    );

    return { options };
}
