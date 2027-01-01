import { createFileRoute, redirect } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { DICTIONARY_LIST_ROUTE, DICTIONARY_LIST_SEARCH_ALL } from '@/dictionary/data';
import { DictionaryReviewView } from '@/dictionary/ui/views/DictionaryReviewView/DictionaryReviewView.tsx';
import { parseIdSearchParam } from '@/shared/utils';

// Проверка «Произношения» (учитель): открывается наушниками в строке списка; ученик приходит
// из фильтра «Ученик» списка (?studentId=). Подчёркивание выводит роут из вложенности списка.
export const Route = createFileRoute('/courses/dictionaries_/$dictionaryId/review')({
    beforeLoad: () => {
        if (!AuthService.hasTeacherAccess()) {
            // Роут списка валидирует search — redirect обязан передать search со всеми ключами.
            throw redirect({ to: DICTIONARY_LIST_ROUTE, search: DICTIONARY_LIST_SEARCH_ALL });
        }
    },
    component: DictionaryReviewRoute,
    validateSearch: (search: Record<string, unknown>) => ({
        studentId: parseIdSearchParam(search.studentId),
    }),
});

function DictionaryReviewRoute() {
    const { dictionaryId } = Route.useParams();
    const id = Number(dictionaryId);
    const { studentId } = Route.useSearch();
    // Без выбранного ученика проверка не открывается: список подсказывает его попапом.
    if (!Number.isInteger(id) || id <= 0 || studentId == null) {
        throw redirect({ to: DICTIONARY_LIST_ROUTE, search: DICTIONARY_LIST_SEARCH_ALL });
    }
    return <DictionaryReviewView dictionaryId={id} studentId={studentId} />;
}
