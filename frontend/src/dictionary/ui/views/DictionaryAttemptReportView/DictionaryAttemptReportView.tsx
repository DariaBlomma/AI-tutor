import { BackLink } from '@/shared/widgets/BackLink/BackLink.tsx';
import { DICTIONARY_STUDENT_LIST_ROUTE } from '@/dictionary/data';
import { DictionaryAttemptReport } from '@/dictionary/ui/widgets/DictionaryAttemptReport/DictionaryAttemptReport.tsx';
import type { DictionaryAttemptReportViewProps } from '@/dictionary/types';

import styles from './DictionaryAttemptReportView.module.scss';

// Страница детального отчёта по попытке словаря (ученик): возврат к списку словарей и отчёт.
export function DictionaryAttemptReportView({ attemptId }: DictionaryAttemptReportViewProps) {
    return (
        <div className={styles.page}>
            <BackLink to={DICTIONARY_STUDENT_LIST_ROUTE} label="К словарям" ariaLabel="Назад к словарям" />
            <DictionaryAttemptReport attemptId={attemptId} />
        </div>
    );
}
