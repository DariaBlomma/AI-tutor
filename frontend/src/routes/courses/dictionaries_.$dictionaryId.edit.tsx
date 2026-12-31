import { createFileRoute, redirect } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { DICTIONARY_LIST_ROUTE, DICTIONARY_LIST_SEARCH_ALL } from '@/dictionary/data';
import { DictionaryFormView } from '@/dictionary/ui/views/DictionaryFormView/DictionaryFormView.tsx';

// Полная форма «Редактировать словарь» (учитель): открывается карандашом в строке списка.
// Подчёркивание в имени выводит роут из вложенности списка (см. dictionaries_.new.tsx).
export const Route = createFileRoute('/courses/dictionaries_/$dictionaryId/edit')({
    beforeLoad: () => {
        if (!AuthService.hasTeacherAccess()) {
            // Роут списка валидирует search — redirect обязан передать search со всеми ключами.
            throw redirect({ to: DICTIONARY_LIST_ROUTE, search: DICTIONARY_LIST_SEARCH_ALL });
        }
    },
    component: DictionaryEditRoute,
});

function DictionaryEditRoute() {
    const { dictionaryId } = Route.useParams();
    const id = Number(dictionaryId);
    if (!Number.isInteger(id) || id <= 0) {
        throw redirect({ to: DICTIONARY_LIST_ROUTE, search: DICTIONARY_LIST_SEARCH_ALL });
    }
    return <DictionaryFormView dictionaryId={id} />;
}
