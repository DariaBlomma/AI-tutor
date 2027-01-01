import { BackLink } from '@/shared/widgets/BackLink/BackLink.tsx';
import { DICTIONARY_LIST_ROUTE, DICTIONARY_LIST_SEARCH_ALL } from '@/dictionary/data';
import { DictionaryReviewSession } from '@/dictionary/ui/widgets/DictionaryReviewSession/DictionaryReviewSession.tsx';
import type { DictionaryReviewViewProps } from '@/dictionary/types';

import styles from './DictionaryReviewView.module.scss';

// Страница проверки «Произношения» (учитель): возврат к списку и проверка попыток выбранного
// ученика. Отметки сохраняются по ходу — по «К словарям» можно уйти и продолжить позже.
export function DictionaryReviewView({ dictionaryId, studentId }: DictionaryReviewViewProps) {
    return (
        <div className={styles.page}>
            <BackLink
                to={DICTIONARY_LIST_ROUTE}
                label="К словарям"
                ariaLabel="Назад к словарям"
                search={DICTIONARY_LIST_SEARCH_ALL}
            />
            <DictionaryReviewSession dictionaryId={dictionaryId} studentId={studentId} />
        </div>
    );
}
