import { Loader } from '@/shared/ui-kit/Loader/Loader.tsx';
import { useDictionariesPage } from '@/dictionary/hooks';
import { DictionaryRow } from '@/dictionary/ui/base/DictionaryRow/DictionaryRow.tsx';
import type { DictionaryTableProps } from '@/dictionary/types';
import { DICTIONARY_STUDENT_COLUMN_LABELS, getDictionaryEmptyText } from '@/dictionary/utils';

import styles from './DictionaryTable.module.scss';

// Таблица списка словарей: сама загружает данные по фильтрам (useDictionariesPage) и рисует
// строки + состояния загрузки/ошибки/пустого списка. Колонка про учеников — по studentColumn.
export function DictionaryTable({ filters, studentColumn }: DictionaryTableProps) {
    const { dictionaries, isLoading, error } = useDictionariesPage(filters);
    const showTable = !isLoading && !error && dictionaries.length > 0;

    return (
        <div className={styles.wrapper}>
            <Loader active={isLoading} />
            {error && <p className={styles.notice}>{error}</p>}
            {!isLoading && !error && dictionaries.length === 0 && (
                <p className={styles.notice}>{getDictionaryEmptyText(filters)}</p>
            )}
            {showTable && (
                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th>Название словаря</th>
                            <th>Слов</th>
                            {studentColumn && <th>{DICTIONARY_STUDENT_COLUMN_LABELS[studentColumn]}</th>}
                            <th>Действия</th>
                        </tr>
                    </thead>
                    <tbody>
                        {dictionaries.map((item) => (
                            <DictionaryRow key={item.id} item={item} studentColumn={studentColumn} />
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}
