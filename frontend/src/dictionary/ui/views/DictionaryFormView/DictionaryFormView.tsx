import { BackLink } from '@/shared/widgets/BackLink/BackLink.tsx';
import { DICTIONARY_LIST_ROUTE, DICTIONARY_LIST_SEARCH_ALL } from '@/dictionary/data';
import { DictionaryForm } from '@/dictionary/ui/widgets/DictionaryForm/DictionaryForm.tsx';
import type { DictionaryFormViewProps } from '@/dictionary/types';

import styles from './DictionaryFormView.module.scss';

// Страница формы словаря (создание или редактирование): «← Назад к списку», заголовок и форма.
export function DictionaryFormView({ dictionaryId }: DictionaryFormViewProps) {
    const isEditMode = dictionaryId !== undefined;

    return (
        <div className={styles.page}>
            <BackLink to={DICTIONARY_LIST_ROUTE} label="Назад к списку" search={DICTIONARY_LIST_SEARCH_ALL} />
            <h1 className={styles.title}>{isEditMode ? 'Редактировать словарь' : 'Создать словарь'}</h1>
            <DictionaryForm dictionaryId={dictionaryId} />
        </div>
    );
}
