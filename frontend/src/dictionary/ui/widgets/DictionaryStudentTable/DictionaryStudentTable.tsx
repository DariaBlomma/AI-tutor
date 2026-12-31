import { useNavigate } from '@tanstack/react-router';

import { DictionaryStudentRow } from '@/dictionary/ui/base/DictionaryStudentRow/DictionaryStudentRow.tsx';
import { DictionaryTableLayout } from '@/dictionary/ui/layouts/DictionaryTableLayout/DictionaryTableLayout.tsx';
import { DICTIONARY_STUDENT_TABLE_COLUMNS, DICTIONARY_TRAINING_ROUTE } from '@/dictionary/data';
import { useStudentDictionariesPage } from '@/dictionary/hooks';
import type { DictionaryStudentTableProps, DictionaryTableState } from '@/dictionary/types';
import { getDictionaryEmptyText } from '@/dictionary/utils';

// Таблица словарей ученика: сама загружает данные по фильтрам (useStudentDictionariesPage) и рисует
// строки в общем каркасе таблицы. «Пройти» ведёт на экран прохождения словаря.
export function DictionaryStudentTable({ filters }: DictionaryStudentTableProps) {
    const navigate = useNavigate();
    const { dictionaries, isLoading, error } = useStudentDictionariesPage(filters);

    const state: DictionaryTableState = {
        isLoading,
        error,
        isEmpty: !isLoading && !error && dictionaries.length === 0,
        emptyText: getDictionaryEmptyText(filters),
    };

    return (
        <DictionaryTableLayout columns={DICTIONARY_STUDENT_TABLE_COLUMNS} state={state}>
            {dictionaries.map((item) => (
                <DictionaryStudentRow
                    key={item.id}
                    item={item}
                    onTrain={() => void navigate({
                        to: DICTIONARY_TRAINING_ROUTE,
                        params: { dictionaryId: String(item.id) },
                    })}
                />
            ))}
        </DictionaryTableLayout>
    );
}
