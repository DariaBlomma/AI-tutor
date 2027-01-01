import { createFileRoute, redirect } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { DICTIONARY_LIST_ROUTE, DICTIONARY_LIST_SEARCH_ALL } from '@/dictionary/data';
import { DictionaryStudentListView } from '@/dictionary/ui/views/DictionaryStudentListView/DictionaryStudentListView.tsx';
import { STUDENT_HOMEWORK_TABS } from '@/reports/data';
import { parseVocabularyModeSearchParam, parseVocabularyScopeSearchParam } from '@/dictionary/utils';
import { parseIdSearchParam } from '@/shared/utils';

// Таб «Словари» внутри «ДЗ» (ученик): список назначенных ему словарей. Фильтры живут в URL
// (?scope=&mode=&courseId=). Учителю здесь нечего делать: его словари — внутри «Курсов».
export const Route = createFileRoute('/reports/dictionaries')({
    beforeLoad: () => {
        if (AuthService.hasTeacherAccess()) {
            // Роут списка словарей валидирует search — redirect обязан передать search.
            throw redirect({ to: DICTIONARY_LIST_ROUTE, search: DICTIONARY_LIST_SEARCH_ALL });
        }
    },
    component: StudentDictionariesRoute,
    validateSearch: (search: Record<string, unknown>) => ({
        scope: parseVocabularyScopeSearchParam(search.scope),
        mode: parseVocabularyModeSearchParam(search.mode),
        courseId: parseIdSearchParam(search.courseId),
    }),
});

function StudentDictionariesRoute() {
    return <DictionaryStudentListView tabs={STUDENT_HOMEWORK_TABS} />;
}
