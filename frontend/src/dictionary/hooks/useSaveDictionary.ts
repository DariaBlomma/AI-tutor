import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';

import { extractErrorMessage } from '@/core/api/utils/errors';
import { DICTIONARY_LIST_ROUTE, DICTIONARY_LIST_SEARCH_ALL } from '@/dictionary/data';
import { DictionaryService } from '@/dictionary/services';
import type { UseSaveDictionaryResult, VocabularySavePayload } from '@/dictionary/types';

/** Сохранение формы словаря: создание или обновление, сброс кэша списков и переход в список. */
export function useSaveDictionary(): UseSaveDictionaryResult {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [isSaving, setIsSaving] = useState(false);

    const save = useCallback(async (payload: VocabularySavePayload, dictionaryId?: number) => {
        setIsSaving(true);
        try {
            if (dictionaryId === undefined) {
                await DictionaryService.createVocabulary(payload);
            } else {
                await DictionaryService.updateVocabulary(dictionaryId, payload);
            }
            // Список и карточка словаря устарели — перечитать при следующем открытии.
            void queryClient.invalidateQueries({ queryKey: ['dictionaries'] });
            void navigate({ to: DICTIONARY_LIST_ROUTE, search: DICTIONARY_LIST_SEARCH_ALL });
            return null;
        } catch (e) {
            return extractErrorMessage(e as Error);
        } finally {
            setIsSaving(false);
        }
    }, [navigate, queryClient]);

    return { save, isSaving };
}
