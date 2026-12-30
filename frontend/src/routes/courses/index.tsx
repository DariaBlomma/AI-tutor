import { createFileRoute } from '@tanstack/react-router';

import { CourseCatalogView } from '@/course/ui/views/CourseCatalogView/CourseCatalogView.tsx';

// Каталог курсов: учитель видит свои курсы и управляет ими (CRUD + привязка учеников),
// ученик — только курсы, к которым привязан (фильтрует бэк). Данные грузит сама вью.
// Хлебные крошки на корне раздела не нужны — страницу открывают табы.
export const Route = createFileRoute('/courses/')({
    component: CourseCatalogRoute,
});

function CourseCatalogRoute() {
    return <CourseCatalogView />;
}
