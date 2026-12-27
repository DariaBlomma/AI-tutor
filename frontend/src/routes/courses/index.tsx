import { createFileRoute } from '@tanstack/react-router';

import { LessonCatalogService } from '@/lesson/services';
import type { LessonCatalogCourse } from '@/lesson/types';
import { LessonCatalogView } from '@/lesson/ui/views/LessonCatalogView/LessonCatalogView.tsx';

// Каталог курсов из БД (GET /api/catalog/courses), доступен обеим ролям без проверки роли.
export const Route = createFileRoute('/courses/')({
    loader: async () => {
        const courses: LessonCatalogCourse[] = await LessonCatalogService.getCatalog();
        return { courses };
    },
    component: LessonCatalogRoute,
});

function LessonCatalogRoute() {
    const { courses } = Route.useLoaderData();
    return <LessonCatalogView courses={courses} />;
}
