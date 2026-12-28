import type { DictionaryListViewProps } from '@/dictionary/types';
import { SectionTabs } from '@/shared/widgets/SectionTabs/SectionTabs.tsx';

import styles from './DictionaryListView.module.scss';

// Страница «Словари»: чтение словарей бэком ещё не реализовано — пока пустое состояние.
// Учитель открывает её внутри «Курсов», ученик — внутри «ДЗ»; табы приходят пропсом.
export function DictionaryListView({ tabs }: DictionaryListViewProps) {
    return (
        <div className={styles.page}>
            {tabs && <SectionTabs items={tabs} />}
            <h1 className={styles.title}>Словари</h1>
            <p className={styles.empty}>Пока нет словарей.</p>
        </div>
    );
}
