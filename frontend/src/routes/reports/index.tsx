import { createFileRoute } from '@tanstack/react-router';
import { ReportsTaskView } from '@/reports/ui/views/ReportsTaskView/ReportsTaskView';
import { parseStudentSearchParam } from '@/reports/utils';

// Выбор ученика на странице отчётов учителя хранится в URL (?student=3): уход на страницу
// работы (отчёт/проверка) и возврат по «К отчётам» не сбрасывают его. Остальные фильтры
// страницы (статус, даты, вариант выполнения, страница пагинации) остаются локальными.
export const Route = createFileRoute('/reports/')({
    component: ReportsTaskView,
    validateSearch: (search: Record<string, unknown>) => ({
        student: parseStudentSearchParam(search.student),
    }),
});
