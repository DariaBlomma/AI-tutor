import { SectionTabs } from '@/shared/widgets/SectionTabs/SectionTabs.tsx';
import { useStudentDictionaryListFilters } from '@/dictionary/hooks';
import { DictionaryStudentFilters } from '@/dictionary/ui/widgets/DictionaryStudentFilters/DictionaryStudentFilters.tsx';
import { DictionaryStudentTable } from '@/dictionary/ui/widgets/DictionaryStudentTable/DictionaryStudentTable.tsx';
import type { DictionaryListViewProps } from '@/dictionary/types';

import styles from './DictionaryStudentListView.module.scss';

// Таб «Словари» ученика (раздел «ДЗ»): табы, фильтр курса и таблица назначенных ему словарей.
// Фильтр живёт в URL — его связывает хук страницы, виджеты получают его пропсами.
export function DictionaryStudentListView({ tabs }: DictionaryListViewProps) {
    const { filters, updateFilters } = useStudentDictionaryListFilters();

    return (
        <div className={styles.page}>
            {tabs && <SectionTabs items={tabs} />}
            <DictionaryStudentFilters filters={filters} onChange={updateFilters} />
            <DictionaryStudentTable filters={filters} />
        </div>
    );
}
