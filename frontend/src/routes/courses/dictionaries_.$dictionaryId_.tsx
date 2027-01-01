import { createFileRoute, redirect } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { DICTIONARY_LIST_ROUTE, DICTIONARY_LIST_SEARCH_ALL } from '@/dictionary/data';
import { DictionaryView } from '@/dictionary/ui/views/DictionaryView/DictionaryView.tsx';

// Просмотр словаря (учитель): открывается глазом в строке списка. Два подчёркивания: начальное
// выводит из вложенности списка, хвостовое ($dictionaryId_) — не делает роут родителем для
// /{id}/edit и /{id}/statistics (иначе они рендерятся внутри него, без своего компонента).
export const Route = createFileRoute('/courses/dictionaries_/$dictionaryId_')({
    beforeLoad: () => {
        if (!AuthService.hasTeacherAccess()) {
            // Роут списка валидирует search — redirect обязан передать search со всеми ключами.
            throw redirect({ to: DICTIONARY_LIST_ROUTE, search: DICTIONARY_LIST_SEARCH_ALL });
        }
    },
    component: DictionaryViewRoute,
});

function DictionaryViewRoute() {
    const { dictionaryId } = Route.useParams();
    const id = Number(dictionaryId);
    if (!Number.isInteger(id) || id <= 0) {
        throw redirect({ to: DICTIONARY_LIST_ROUTE, search: DICTIONARY_LIST_SEARCH_ALL });
    }
    return <DictionaryView dictionaryId={id} />;
}
