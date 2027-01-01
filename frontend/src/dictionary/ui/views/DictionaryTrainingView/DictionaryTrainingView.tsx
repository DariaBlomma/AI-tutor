import { BackLink } from '@/shared/widgets/BackLink/BackLink.tsx';
import { DICTIONARY_STUDENT_LIST_ROUTE } from '@/dictionary/data';
import { DictionaryTrainingSession } from '@/dictionary/ui/widgets/DictionaryTrainingSession/DictionaryTrainingSession.tsx';
import type { DictionaryTrainingViewProps } from '@/dictionary/types';

import styles from './DictionaryTrainingView.module.scss';

// Экран прохождения словаря учеником (таб «Словари» в «ДЗ»): возврат к списку и проход по словам.
// Попытка сохраняется по ходу — по «К словарям» можно уйти и продолжить позже.
export function DictionaryTrainingView({ dictionaryId }: DictionaryTrainingViewProps) {
    return (
        <div className={styles.page}>
            <BackLink to={DICTIONARY_STUDENT_LIST_ROUTE} label="К словарям" ariaLabel="Назад к словарям" />
            <DictionaryTrainingSession dictionaryId={dictionaryId} />
        </div>
    );
}
