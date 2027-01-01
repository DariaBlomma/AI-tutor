import { useCallback, useEffect, useMemo, useState } from 'react';

import type {
    DictionaryFormState,
    DictionaryWordRow,
    DictionaryWordsInput,
    UseDictionaryFormResult,
} from '@/dictionary/types';
import { useVocabularyDetail } from './useVocabularyDetail.ts';
import {
    DICTIONARY_FORM_EMPTY_STATE,
    buildWordRowsPayload,
    parseVocabularyColumns,
    toDictionaryFormState,
    validateDictionaryForm,
} from '@/dictionary/utils';

/**
 * Состояние полной формы словаря. Без dictionaryId — создание с пустой формой, с ним —
 * редактирование: форма заполняется загруженным словарём. Ошибки считаются на лету,
 * показываются после первой попытки сохранения.
 */
export function useDictionaryForm(dictionaryId?: number): UseDictionaryFormResult {
    const { dictionary, isLoading, error: loadError } = useVocabularyDetail(dictionaryId);
    const isEditMode = dictionaryId !== undefined;
    const [state, setState] = useState<DictionaryFormState>(
        isEditMode
            ? { ...DICTIONARY_FORM_EMPTY_STATE, wordRows: [] }
            : DICTIONARY_FORM_EMPTY_STATE,
    );
    const [isSubmitted, setIsSubmitted] = useState(false);

    useEffect(() => {
        if (dictionary) {
            setState(toDictionaryFormState(dictionary));
        }
    }, [dictionary]);

    const errors = useMemo(() => validateDictionaryForm(state, isEditMode), [state, isEditMode]);
    // Создание: разбор трёх колонок (null — не сходятся); редактирование: строки с id как есть.
    const words = useMemo(
        () => (isEditMode ? buildWordRowsPayload(state.wordRows) : parseVocabularyColumns(state.words).rows),
        [isEditMode, state.words, state.wordRows],
    );

    const setField = useCallback((patch: Partial<DictionaryFormState>) => {
        setState((prev) => ({ ...prev, ...patch }));
    }, []);
    const setWords = useCallback((patch: Partial<DictionaryWordsInput>) => {
        setState((prev) => ({ ...prev, words: { ...prev.words, ...patch } }));
    }, []);
    const setWordRows = useCallback((wordRows: DictionaryWordRow[]) => {
        setState((prev) => ({ ...prev, wordRows }));
    }, []);
    const markSubmitted = useCallback(() => setIsSubmitted(true), []);

    return {
        state,
        errors,
        isEditMode,
        isSubmitted,
        markSubmitted,
        setField,
        setWords,
        setWordRows,
        words,
        isLoading,
        loadError,
    };
}
