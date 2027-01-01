import { useNavigate } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import {
    DICTIONARY_EDIT_ROUTE,
    DICTIONARY_STATISTICS_ROUTE,
    DICTIONARY_TABLE_COLUMNS,
    DICTIONARY_VIEW_ROUTE,
} from '@/dictionary/data';
import { useDictionariesPage } from '@/dictionary/hooks';
import { DictionaryRow } from '@/dictionary/ui/base/DictionaryRow/DictionaryRow.tsx';
import { DictionaryTableLayout } from '@/dictionary/ui/layouts/DictionaryTableLayout/DictionaryTableLayout.tsx';
import type { DictionaryTableProps, DictionaryTableState } from '@/dictionary/types';
import { getDictionaryEmptyText } from '@/dictionary/utils';

// Таблица списка словарей учителя: сама загружает данные по фильтрам (useDictionariesPage) и рисует
// строки в общем каркасе таблицы. Глаз ведёт на просмотр словаря, карандаш — на форму редактирования
// и доступен автору словаря (админ может любой), график — на страницу истории и статистики.
export function DictionaryTable({ filters }: DictionaryTableProps) {
    const navigate = useNavigate();
    const { dictionaries, isLoading, error } = useDictionariesPage(filters);

    const state: DictionaryTableState = {
        isLoading,
        error,
        isEmpty: !isLoading && !error && dictionaries.length === 0,
        emptyText: getDictionaryEmptyText(filters),
    };

    return (
        <DictionaryTableLayout columns={DICTIONARY_TABLE_COLUMNS} state={state}>
            {dictionaries.map((item) => (
                <DictionaryRow
                    key={item.id}
                    item={item}
                    canEdit={AuthService.canManageResource(item.createdById)}
                    onOpen={() => void navigate({
                        to: DICTIONARY_VIEW_ROUTE,
                        params: { dictionaryId: String(item.id) },
                    })}
                    onEdit={() => void navigate({
                        to: DICTIONARY_EDIT_ROUTE,
                        params: { dictionaryId: String(item.id) },
                    })}
                    onStatistics={() => void navigate({
                        to: DICTIONARY_STATISTICS_ROUTE,
                        params: { dictionaryId: String(item.id) },
                        search: { studentId: undefined },
                    })}
                />
            ))}
        </DictionaryTableLayout>
    );
}
