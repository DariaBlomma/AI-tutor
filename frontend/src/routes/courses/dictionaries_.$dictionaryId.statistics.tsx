import { createFileRoute, redirect } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { DICTIONARY_LIST_ROUTE, DICTIONARY_LIST_SEARCH_ALL } from '@/dictionary/data';
import { parseIdSearchParam } from '@/shared/utils';
import { DictionaryStatisticsView } from '@/dictionary/ui/views/DictionaryStatisticsView/DictionaryStatisticsView.tsx';

// Страница истории и статистики словаря (учитель): открывается иконкой статистики в строке списка.
// Фильтр ученика живёт в URL (?studentId=). Подчёркивание выводит роут из вложенности списка.
export const Route = createFileRoute('/courses/dictionaries_/$dictionaryId/statistics')({
    beforeLoad: () => {
        if (!AuthService.hasTeacherAccess()) {
            // Роут списка валидирует search — redirect обязан передать search со всеми ключами.
            throw redirect({ to: DICTIONARY_LIST_ROUTE, search: DICTIONARY_LIST_SEARCH_ALL });
        }
    },
    component: DictionaryStatisticsRoute,
    validateSearch: (search: Record<string, unknown>) => ({
        studentId: parseIdSearchParam(search.studentId),
    }),
});

function DictionaryStatisticsRoute() {
    const { dictionaryId } = Route.useParams();
    const id = Number(dictionaryId);
    if (!Number.isInteger(id) || id <= 0) {
        throw redirect({ to: DICTIONARY_LIST_ROUTE, search: DICTIONARY_LIST_SEARCH_ALL });
    }
    return <DictionaryStatisticsView dictionaryId={id} />;
}
