import type { CourseCatalogCourse } from '@/course/types/models';

/** Результат хука useCourseCatalog. */
export interface UseCourseCatalogResult {
    courses: CourseCatalogCourse[];
    isLoading: boolean;
    isError: boolean;
    error: Error | null;
}
