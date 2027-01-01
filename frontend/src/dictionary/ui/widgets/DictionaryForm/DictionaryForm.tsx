import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';

import { BaseButton } from '@/shared/ui-kit/BaseButton/BaseButton.tsx';
import { Loader } from '@/shared/ui-kit/Loader/Loader.tsx';
import { DICTIONARY_LIST_ROUTE, DICTIONARY_LIST_SEARCH_ALL } from '@/dictionary/data';
import { useDictionaryForm, useSaveDictionary } from '@/dictionary/hooks';
import { DictionaryWordsFields } from '@/dictionary/ui/base/DictionaryWordsFields/DictionaryWordsFields.tsx';
import { DictionaryWordsRows } from '@/dictionary/ui/base/DictionaryWordsRows/DictionaryWordsRows.tsx';
import { DictionaryInfoFields } from '@/dictionary/ui/widgets/DictionaryInfoFields/DictionaryInfoFields.tsx';
import type { DictionaryFormErrors, DictionaryFormProps } from '@/dictionary/types';
import { buildVocabularyPayload, hasDictionaryFormErrors } from '@/dictionary/utils';

import styles from './DictionaryForm.module.scss';

const NO_ERRORS: DictionaryFormErrors = { title: undefined, courseId: undefined, students: undefined, words: undefined };

// Форма словаря (создание без id, редактирование — с ним): сама загружает словарь, держит состояние
// и сохраняет. Ошибки полей, включая несовпадение строк содержимого, показываются только после
// первой попытки сохранения — при наборе ничего не навязывается.
export function DictionaryForm({ dictionaryId }: DictionaryFormProps) {
    const navigate = useNavigate();
    const form = useDictionaryForm(dictionaryId);
    const { save, isSaving } = useSaveDictionary();
    const [submitError, setSubmitError] = useState<string | null>(null);
    const isEditMode = dictionaryId !== undefined;

    const handleSubmit = async () => {
        form.markSubmitted();
        setSubmitError(null);
        if (hasDictionaryFormErrors(form.errors) || form.words === null) {
            return;
        }
        setSubmitError(await save(buildVocabularyPayload(form.state, form.words), dictionaryId));
    };

    if (form.isLoading) {
        return <Loader />;
    }
    if (form.loadError) {
        return <p className={styles.notice}>{form.loadError}</p>;
    }

    const shownErrors = form.isSubmitted ? form.errors : NO_ERRORS;
    const wordsError = shownErrors.words ?? null;

    return (
        <div className={styles.form}>
            <DictionaryInfoFields state={form.state} errors={shownErrors} onChange={form.setField} />

            <section className={styles.section}>
                <h2 className={styles.subtitle}>Содержимое словаря</h2>
                {form.isEditMode ? (
                    <DictionaryWordsRows
                        rows={form.state.wordRows}
                        error={wordsError}
                        onChange={form.setWordRows}
                    />
                ) : (
                    <>
                        <p className={styles.hint}>
                            Каждая строка в одном поле связывается со строкой с тем же номером в других полях.
                            Вставьте список из Excel или наберите с новой строки.
                        </p>
                        <DictionaryWordsFields value={form.state.words} error={wordsError} onChange={form.setWords} />
                    </>
                )}
            </section>

            {submitError && <p className={styles.error}>{submitError}</p>}
            <div className={styles.actions}>
                <BaseButton
                    variant="outline"
                    onClick={() => void navigate({ to: DICTIONARY_LIST_ROUTE, search: DICTIONARY_LIST_SEARCH_ALL })}
                >
                    Отмена
                </BaseButton>
                <BaseButton onClick={() => void handleSubmit()} disabled={isSaving}>
                    {isSaving ? 'Сохраняем…' : (isEditMode ? 'Сохранить' : 'Создать словарь')}
                </BaseButton>
            </div>
        </div>
    );
}
