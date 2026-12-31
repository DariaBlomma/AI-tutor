import { useNavigate } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { Loader } from '@/shared/ui-kit/Loader/Loader.tsx';
import { DICTIONARY_EDIT_ROUTE } from '@/dictionary/data';
import { useDictionariesPage } from '@/dictionary/hooks';
import { DictionaryRow } from '@/dictionary/ui/base/DictionaryRow/DictionaryRow.tsx';
import type { DictionaryTableProps } from '@/dictionary/types';
import { getDictionaryEmptyText } from '@/dictionary/utils';

import styles from './DictionaryTable.module.scss';

// Таблица списка словарей: сама загружает данные по фильтрам (useDictionariesPage) и рисует
// строки + состояния загрузки/ошибки/пустого списка. Карандаш ведёт на форму редактирования
// и доступен автору словаря (админ может любой).
export function DictionaryTable({ filters }: DictionaryTableProps) {
    const navigate = useNavigate();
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
                            <th>Ученики</th>
                            <th>Действия</th>
                        </tr>
                    </thead>
                    <tbody>
                        {dictionaries.map((item) => (
                            <DictionaryRow
                                key={item.id}
                                item={item}
                                canEdit={AuthService.canManageResource(item.createdById)}
                                onEdit={() => void navigate({
                                    to: DICTIONARY_EDIT_ROUTE,
                                    params: { dictionaryId: String(item.id) },
                                })}
                            />
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}
