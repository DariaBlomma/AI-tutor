import { createFileRoute } from '@tanstack/react-router';

import { CourseCatalogView } from '@/course/ui/views/CourseCatalogView/CourseCatalogView.tsx';
import { Breadcrumbs } from '@/shared/widgets/Breadcrumbs/Breadcrumbs.tsx';

// Каталог курсов: учитель видит свои курсы и управляет ими (CRUD + привязка учеников),
// ученик — только курсы, к которым привязан (фильтрует бэк). Данные грузит сама вью.
export const Route = createFileRoute('/courses/')({
    component: CourseCatalogRoute,
});

function CourseCatalogRoute() {
    return (
        <>
            {/* Корень раздела: единственный элемент-текущая страница (без to). */}
            <Breadcrumbs items={[{ label: 'Курсы' }]} />
            <CourseCatalogView />
        </>
    );
}
