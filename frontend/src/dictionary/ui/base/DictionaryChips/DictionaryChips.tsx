import type { DictionaryChipsProps } from '@/dictionary/types';

import styles from './DictionaryChips.module.scss';

// Информационные чипы словаря (курс, урок, «Индивидуальный», название словаря) в ряд с переносом.
export function DictionaryChips({ chips }: DictionaryChipsProps) {
    if (chips.length === 0) {
        return null;
    }
    return (
        <div className={styles.chips}>
            {chips.map((chip) => (
                <span key={chip} className={styles.chip}>{chip}</span>
            ))}
        </div>
    );
}
