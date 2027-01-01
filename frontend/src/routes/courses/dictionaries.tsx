import { createFileRoute, redirect } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { COURSE_SECTION_TABS } from '@/course/data';
import { DictionaryListView } from '@/dictionary/ui/views/DictionaryListView/DictionaryListView.tsx';
import { parseVocabularyModeSearchParam, parseVocabularyScopeSearchParam } from '@/dictionary/utils';
import { parseIdSearchParam } from '@/shared/utils';

// Таб «Словари» внутри «Курсов» (учитель): список словарей учителя. Фильтры списка живут в URL
// (?scope=&mode=&courseId=&studentId=) — возврат на страницу и прямая ссылка их сохраняют.
export const Route = createFileRoute('/courses/dictionaries')({
    beforeLoad: () => {
        if (!AuthService.hasTeacherAccess()) {
            throw redirect({ to: '/courses' });
        }
    },
    component: CourseDictionariesRoute,
    validateSearch: (search: Record<string, unknown>) => ({
        scope: parseVocabularyScopeSearchParam(search.scope),
        mode: parseVocabularyModeSearchParam(search.mode),
        courseId: parseIdSearchParam(search.courseId),
        studentId: parseIdSearchParam(search.studentId),
    }),
});

function CourseDictionariesRoute() {
    return <DictionaryListView tabs={COURSE_SECTION_TABS} />;
}
