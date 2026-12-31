import { createFileRoute, redirect } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { DICTIONARY_LIST_ROUTE, DICTIONARY_LIST_SEARCH_ALL } from '@/dictionary/data';
import { DictionaryAttemptReportView } from '@/dictionary/ui/views/DictionaryAttemptReportView/DictionaryAttemptReportView.tsx';

// Детальный отчёт по попытке словаря (ученик): открывается после прохождения. Доступ учителя
// к этой же странице появится вместе со столбцом дат в его списке словарей. Файл с подчёркиванием
// (dictionaries_) — выводит из вложенности роута списка.
export const Route = createFileRoute('/reports/dictionaries_/attempts/$attemptId')({
    beforeLoad: () => {
        if (AuthService.hasTeacherAccess()) {
            throw redirect({ to: DICTIONARY_LIST_ROUTE, search: DICTIONARY_LIST_SEARCH_ALL });
        }
    },
    component: StudentDictionaryAttemptRoute,
});

function StudentDictionaryAttemptRoute() {
    const { attemptId } = Route.useParams();
    return <DictionaryAttemptReportView attemptId={Number(attemptId)} />;
}
