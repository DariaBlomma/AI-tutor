import { createFileRoute, redirect } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { DICTIONARY_LIST_ROUTE, DICTIONARY_LIST_SEARCH_ALL } from '@/dictionary/data';
import { DictionaryFormView } from '@/dictionary/ui/views/DictionaryFormView/DictionaryFormView.tsx';

// Полная форма «Создать словарь» (учитель): открывается кнопкой на странице списка.
// Подчёркивание в имени (dictionaries_.new) выводит роут из вложенности списка: иначе он
// рендерился бы в Outlet списка и наследовал бы его validateSearch. Адрес при этом /courses/dictionaries/new.
export const Route = createFileRoute('/courses/dictionaries_/new')({
    beforeLoad: () => {
        if (!AuthService.hasTeacherAccess()) {
            // Роут списка валидирует search — redirect обязан передать search со всеми ключами.
            throw redirect({ to: DICTIONARY_LIST_ROUTE, search: DICTIONARY_LIST_SEARCH_ALL });
        }
    },
    component: DictionaryCreateRoute,
});

function DictionaryCreateRoute() {
    return <DictionaryFormView />;
}
