import { SectionTabs } from '@/shared/widgets/SectionTabs/SectionTabs.tsx';
import type { DictionaryListViewProps } from '@/dictionary/types';

import styles from './DictionaryStudentListView.module.scss';

// Таб «Словари» ученика (раздел «ДЗ»): список словарей ученика бэком ещё не отдаёт —
// пустое состояние. Табы приходят пропсом. Словари учителя — DictionaryListView в «Курсах».
export function DictionaryStudentListView({ tabs }: DictionaryListViewProps) {
    return (
        <div className={styles.page}>
            {tabs && <SectionTabs items={tabs} />}
            <h1 className={styles.title}>Словари</h1>
            <p className={styles.empty}>Пока нет словарей.</p>
        </div>
    );
}
