import type { DictionaryTitleProps } from '@/dictionary/types';
import { DictionaryChips } from '@/dictionary/ui/base/DictionaryChips/DictionaryChips.tsx';

import styles from './DictionaryTitle.module.scss';

// Ячейка «название + чипы» строки списка словарей (учителя и ученика): название и чипы под ним.
export function DictionaryTitle({ title, chips }: DictionaryTitleProps) {
    return (
        <>
            <div className={styles.title}>{title}</div>
            {chips.length > 0 && (
                <div className={styles.chips}>
                    <DictionaryChips chips={chips} />
                </div>
            )}
        </>
    );
}
