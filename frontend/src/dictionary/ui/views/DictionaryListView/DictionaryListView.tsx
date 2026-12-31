import { useNavigate } from '@tanstack/react-router';

import { BaseButton } from '@/shared/ui-kit/BaseButton/BaseButton.tsx';
import { SectionTabs } from '@/shared/widgets/SectionTabs/SectionTabs.tsx';
import { DICTIONARY_CREATE_ROUTE } from '@/dictionary/data';
import { useDictionaryListFilters } from '@/dictionary/hooks';
import { DictionaryFilters } from '@/dictionary/ui/widgets/DictionaryFilters/DictionaryFilters.tsx';
import { DictionaryTable } from '@/dictionary/ui/widgets/DictionaryTable/DictionaryTable.tsx';
import type { DictionaryListViewProps } from '@/dictionary/types';

import styles from './DictionaryListView.module.scss';

// Страница «Мои словари» учителя (таб «Словари» раздела «Курсы»): табы, одна горизонталь
// с кнопкой создания и фильтрами, таблица. Фильтры живут в URL — их связывает хук страницы,
// виджеты получают их пропсами.
export function DictionaryListView({ tabs }: DictionaryListViewProps) {
    const navigate = useNavigate();
    const { filters, updateFilters } = useDictionaryListFilters();

    return (
        <div className={styles.page}>
            {tabs && <SectionTabs items={tabs} />}
            <div className={styles.toolbar}>
                <BaseButton onClick={() => void navigate({ to: DICTIONARY_CREATE_ROUTE })}>
                    + Создать словарь
                </BaseButton>
                <DictionaryFilters filters={filters} onChange={updateFilters} />
            </div>
            <DictionaryTable filters={filters} />
        </div>
    );
}
