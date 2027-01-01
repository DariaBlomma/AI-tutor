import type { BaseFilterFieldProps } from './types';

import styles from './BaseFilterField.module.scss';

// Поле фильтра: подпись слева («Курс:») и элемент управления справа — как в макетах списков.
export function BaseFilterField({ label, children }: BaseFilterFieldProps) {
    return (
        <div className={styles.field}>
            <span className={styles.label}>{label}</span>
            {children}
        </div>
    );
}
