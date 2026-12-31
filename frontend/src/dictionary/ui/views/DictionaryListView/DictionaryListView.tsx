import { BaseButton } from '@/shared/ui-kit/BaseButton/BaseButton.tsx';
import { SectionTabs } from '@/shared/widgets/SectionTabs/SectionTabs.tsx';
import { useDictionaryListFilters } from '@/dictionary/hooks';
import { DictionaryFilters } from '@/dictionary/ui/widgets/DictionaryFilters/DictionaryFilters.tsx';
import { DictionaryTable } from '@/dictionary/ui/widgets/DictionaryTable/DictionaryTable.tsx';
import type { DictionaryListViewProps } from '@/dictionary/types';

import styles from './DictionaryListView.module.scss';

// Страница «Мои словари» учителя (таб «Словари» раздела «Курсы»): табы, одна горизонталь
// с кнопкой создания и фильтрами, таблица. Фильтры живут в URL — их связывает хук страницы,
// виджеты получают их пропсами. Кнопка «Создать» и действия строк выключены до своих шагов фичи.
export function DictionaryListView({ tabs }: DictionaryListViewProps) {
    const { filters, studentColumn, updateFilters } = useDictionaryListFilters();

    return (
        <div className={styles.page}>
            {tabs && <SectionTabs items={tabs} />}
            <div className={styles.toolbar}>
                <BaseButton disabled>+ Создать словарь</BaseButton>
                <DictionaryFilters filters={filters} onChange={updateFilters} />
            </div>
            <DictionaryTable filters={filters} studentColumn={studentColumn} />
        </div>
    );
}
