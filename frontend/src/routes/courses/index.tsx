import { createFileRoute } from '@tanstack/react-router';

import { LessonCatalogView } from '@/lesson/ui/views/LessonCatalogView/LessonCatalogView.tsx';

// Каталог курсов — статичный словарь учебного контента, доступен обеим ролям без проверки роли.
export const Route = createFileRoute('/courses/')({
    component: LessonCatalogView,
});
