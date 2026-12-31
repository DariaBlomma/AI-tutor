import { DictionaryTableLayout } from '@/dictionary/ui/layouts/DictionaryTableLayout/DictionaryTableLayout.tsx';
import { DictionaryStudentRow } from '@/dictionary/ui/base/DictionaryStudentRow/DictionaryStudentRow.tsx';
import { DICTIONARY_STUDENT_TABLE_COLUMNS } from '@/dictionary/data';
import { useStudentDictionariesPage } from '@/dictionary/hooks';
import type { DictionaryStudentTableProps, DictionaryTableState } from '@/dictionary/types';
import { getDictionaryEmptyText } from '@/dictionary/utils';

// Таблица словарей ученика: сама загружает данные по фильтрам (useStudentDictionariesPage) и рисует
// строки в общем каркасе таблицы со состояниями загрузки, ошибки и пустого списка.
export function DictionaryStudentTable({ filters }: DictionaryStudentTableProps) {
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
                <DictionaryStudentRow key={item.id} item={item} />
            ))}
        </DictionaryTableLayout>
    );
}
