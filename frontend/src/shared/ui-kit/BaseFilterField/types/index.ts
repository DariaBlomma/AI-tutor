import type { ReactNode } from 'react';

// Поле фильтра: подпись слева («Курс:») и элемент управления справа; на узком экране — не шире родителя.
export interface BaseFilterFieldProps {
    /** Подпись слева от элемента управления. */
    label: string;
    /** Элемент управления (селект, инпут). */
    children: ReactNode;
}
