import { createFileRoute, redirect } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { DICTIONARY_LIST_ROUTE, DICTIONARY_LIST_SEARCH_ALL } from '@/dictionary/data';
import { DictionaryTrainingView } from '@/dictionary/ui/views/DictionaryTrainingView/DictionaryTrainingView.tsx';

// Экран прохождения словаря учеником (таб «Словари» в «ДЗ»): старт или продолжение попытки.
// Файл с подчёркиванием (dictionaries_) — выводит из вложенности роута списка. Учителю здесь
// нечего делать: его словари — внутри «Курсов».
export const Route = createFileRoute('/reports/dictionaries_/$dictionaryId/training')({
    beforeLoad: () => {
        if (AuthService.hasTeacherAccess()) {
            throw redirect({ to: DICTIONARY_LIST_ROUTE, search: DICTIONARY_LIST_SEARCH_ALL });
        }
    },
    component: StudentDictionaryTrainingRoute,
});

function StudentDictionaryTrainingRoute() {
    const { dictionaryId } = Route.useParams();
    return <DictionaryTrainingView dictionaryId={Number(dictionaryId)} />;
}
