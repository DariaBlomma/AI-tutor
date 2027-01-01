import type { ReactNode } from 'react';

import styles from './PositionAnswerCard.module.scss';

/** Тон строки ответа: верный (зелёная), ошибочный (красная), без тона. */
export type PositionAnswerRowTone = 'correct' | 'wrong' | 'none';

/** Соответствие тона строки CSS-классу модуля. */
const TONE_CLASS: Record<PositionAnswerRowTone, string> = {
    correct: styles.toneCorrect,
    wrong: styles.toneWrong,
    none: styles.toneNone,
};

/** Пропсы строки ответа в карточке пункта разбора: «Ответ ученика: …», «Правильный: …». */
export interface PositionAnswerRowProps {
    label: string;
    value: ReactNode;
    tone?: PositionAnswerRowTone;
}

/** Строка «подпись — значение» в карточке пункта разбора: единый дизайн с ReportPositionItem. */
export function PositionAnswerRow({ label, value, tone = 'none' }: PositionAnswerRowProps) {
    return (
        <div className={`${styles.answerRow} ${TONE_CLASS[tone]}`}>
            <span className={styles.answerLabel}>{label}</span>
            <span className={styles.answerValue}>{value}</span>
        </div>
    );
}
