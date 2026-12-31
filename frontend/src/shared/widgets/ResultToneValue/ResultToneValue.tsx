import type { ReactNode } from 'react';

import type { ResultTone } from '@/shared/utils';

import styles from './ResultToneValue.module.scss';

/** Соответствие тона результата CSS-классу модуля. */
const TONE_CLASS: Record<ResultTone, string> = {
    low: styles.toneLow,
    belowAverage: styles.toneBelowAverage,
    average: styles.toneAverage,
    good: styles.toneGood,
    perfect: styles.tonePerfect,
};

/** Пропсы значения результата в цвете тона ( getResultTone): зелёный/жёлтый/красный как в таблицах отчётов. */
export interface ResultToneValueProps {
    tone: ResultTone;
    children: ReactNode;
}

/** Значение результата в цвете тона: единый источник цветов тона для отчётов и словарей. */
export function ResultToneValue({ tone, children }: ResultToneValueProps) {
    return <span className={TONE_CLASS[tone]}>{children}</span>;
}
