import { Loader } from '@/shared/ui-kit/Loader/Loader.tsx';
import type { DictionaryTableLayoutProps } from '@/dictionary/types';

import styles from './DictionaryTableLayout.module.scss';

// Каркас таблицы списков словарей (учителя и ученика): загрузка, ошибка и пустой список показываются
// вместо таблицы; заголовки — пропсом, строки — children. Данные не загружает.
export function DictionaryTableLayout({ columns, state, children }: DictionaryTableLayoutProps) {
    const showTable = !state.isLoading && !state.error && !state.isEmpty;

    return (
        <div className={styles.wrapper}>
            <Loader active={state.isLoading} />
            {state.error && <p className={styles.notice}>{state.error}</p>}
            {state.isEmpty && <p className={styles.notice}>{state.emptyText}</p>}
            {showTable && (
                <table className={styles.table}>
                    <thead>
                        <tr>
                            {columns.map((column) => (
                                <th key={column}>{column}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>{children}</tbody>
                </table>
            )}
        </div>
    );
}
