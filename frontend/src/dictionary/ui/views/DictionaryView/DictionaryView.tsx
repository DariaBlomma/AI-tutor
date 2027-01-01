import { useNavigate } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { BackLink } from '@/shared/widgets/BackLink/BackLink.tsx';
import { BaseButton } from '@/shared/ui-kit/BaseButton/BaseButton.tsx';
import { Loader } from '@/shared/ui-kit/Loader/Loader.tsx';
import { DICTIONARY_EDIT_ROUTE, DICTIONARY_LIST_ROUTE, DICTIONARY_LIST_SEARCH_ALL, DICTIONARY_WORDS_TABLE_COLUMNS } from '@/dictionary/data';
import { useVocabularyDetail } from '@/dictionary/hooks';
import { DictionaryChips } from '@/dictionary/ui/base/DictionaryChips/DictionaryChips.tsx';
import { DictionaryTableLayout } from '@/dictionary/ui/layouts/DictionaryTableLayout/DictionaryTableLayout.tsx';
import type { DictionaryTableState, DictionaryViewProps } from '@/dictionary/types';
import { getDictionaryChips } from '@/dictionary/utils';

import styles from './DictionaryView.module.scss';

// Страница просмотра словаря (учитель, дизайн «Открыть словарь»): заголовок с чипами,
// «Редактировать» у автора и админа, таблица всех слов словаря. Данные загружает useVocabularyDetail.
export function DictionaryView({ dictionaryId }: DictionaryViewProps) {
    const navigate = useNavigate();
    const { dictionary, isLoading, error, reload } = useVocabularyDetail(dictionaryId);

    if (isLoading) {
        return <Loader />;
    }

    if (error || !dictionary) {
        return (
            <div className={styles.page}>
                <BackLink to={DICTIONARY_LIST_ROUTE} label="Назад к списку словарей" search={DICTIONARY_LIST_SEARCH_ALL} />
                <div className={styles.error}>
                    <p>Не удалось загрузить словарь</p>
                    {error && <p className={styles.errorDetail}>{error}</p>}
                    <BaseButton onClick={reload}>Повторить</BaseButton>
                </div>
            </div>
        );
    }

    const state: DictionaryTableState = {
        isLoading: false,
        error: null,
        isEmpty: dictionary.words.length === 0,
        emptyText: 'В словаре пока нет слов.',
    };

    return (
        <div className={styles.page}>
            <BackLink to={DICTIONARY_LIST_ROUTE} label="Назад к списку словарей" search={DICTIONARY_LIST_SEARCH_ALL} />
            <header className={styles.header}>
                <div className={styles.titleBlock}>
                    <h1 className={styles.title}>{dictionary.title}</h1>
                    <DictionaryChips chips={getDictionaryChips(dictionary)} />
                </div>
                <BaseButton
                    disabled={!AuthService.canManageResource(dictionary.createdById)}
                    onClick={() => void navigate({
                        to: DICTIONARY_EDIT_ROUTE,
                        params: { dictionaryId: String(dictionary.id) },
                    })}
                >
                    Редактировать
                </BaseButton>
            </header>
            <DictionaryTableLayout columns={DICTIONARY_WORDS_TABLE_COLUMNS} state={state}>
                {dictionary.words.map((word) => (
                    <tr key={word.id}>
                        <td>{word.word || '—'}</td>
                        <td>{word.transcription || '—'}</td>
                        <td>{word.translation || '—'}</td>
                    </tr>
                ))}
            </DictionaryTableLayout>
        </div>
    );
}
