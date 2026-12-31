import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { extractErrorMessage } from '@/core/api/utils/errors';
import { DictionaryService } from '@/dictionary/services';
import type {
    DictionaryFormState,
    DictionaryWordsInput,
    UseDictionaryFormResult,
} from '@/dictionary/types';
import {
    DICTIONARY_FORM_EMPTY_STATE,
    parseVocabularyColumns,
    toDictionaryFormState,
    validateDictionaryForm,
} from '@/dictionary/utils';

/** Словарь целиком для редактирования; без id (создание) запрос не идёт. */
function useVocabularyDetail(dictionaryId?: number) {
    const { data, isLoading, error } = useQuery({
        queryKey: ['dictionaries', 'detail', dictionaryId],
        queryFn: () => DictionaryService.getVocabulary(dictionaryId ?? 0),
        enabled: dictionaryId !== undefined,
    });
    return {
        dictionary: data ?? null,
        isLoading: dictionaryId !== undefined && isLoading,
        error: error ? extractErrorMessage(error as Error) : null,
    };
}

/**
 * Состояние полной формы словаря. Без dictionaryId — создание с пустой формой, с ним —
 * редактирование: форма заполняется загруженным словарём. Ошибки считаются на лету,
 * показываются после первой попытки сохранения.
 */
export function useDictionaryForm(dictionaryId?: number): UseDictionaryFormResult {
    const { dictionary, isLoading, error: loadError } = useVocabularyDetail(dictionaryId);
    const [state, setState] = useState<DictionaryFormState>(DICTIONARY_FORM_EMPTY_STATE);
    const [isSubmitted, setIsSubmitted] = useState(false);

    useEffect(() => {
        if (dictionary) {
            setState(toDictionaryFormState(dictionary));
        }
    }, [dictionary]);

    const errors = useMemo(() => validateDictionaryForm(state), [state]);
    const words = useMemo(() => parseVocabularyColumns(state.words).rows, [state.words]);

    const setField = useCallback((patch: Partial<DictionaryFormState>) => {
        setState((prev) => ({ ...prev, ...patch }));
    }, []);
    const setWords = useCallback((patch: Partial<DictionaryWordsInput>) => {
        setState((prev) => ({ ...prev, words: { ...prev.words, ...patch } }));
    }, []);
    const markSubmitted = useCallback(() => setIsSubmitted(true), []);

    return {
        state,
        errors,
        isSubmitted,
        markSubmitted,
        setField,
        setWords,
        words,
        isLoading,
        loadError,
    };
}
