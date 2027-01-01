import type { ReactNode } from 'react';

import { IconCheck, IconCross } from '@/shared/icons';

import styles from './PositionAnswerCard.module.scss';

/** Вердикт карточки пункта: верно (✓), ошибка (✗) или без вердикта (нейтральный бейдж). */
export type PositionAnswerStatus = 'correct' | 'wrong' | 'neutral';

/** Пропсы карточки пункта разбора: шапка с вердиктом, вопрос и строки ответов. Общая для отчёта
 *  по заданиям (ReportPositionItem) и отчёта по словарю (DictionaryAttemptWordCard). */
export interface PositionAnswerCardProps {
    /** Подпись в шапке: «Утверждение 3», «Слово 2». */
    header: string;
    status: PositionAnswerStatus;
    /** Нейтральный бейдж вместо иконки вердикта («Лишнее», «На проверке»). */
    badge?: string;
    /** Вопрос: утверждение, перевод, слово с транскрипцией. */
    prompt?: ReactNode;
    /** Строки ответов (PositionAnswerRow) и пояснения. */
    children?: ReactNode;
}

/** Карточка пункта разбора отчёта: единый дизайн «Утверждение/Слово N + вердикт + ответы». */
export function PositionAnswerCard({ header, status, badge, prompt, children }: PositionAnswerCardProps) {
    return (
        <article className={styles.card}>
            <div className={styles.header}>
                <span className={styles.headerLabel}>{header}</span>
                {badge ? (
                    <span className={styles.badge}>{badge}</span>
                ) : (
                    <span className={`${styles.status} ${status === 'correct' ? styles.correct : styles.wrong}`}>
                        {status === 'correct' ? <IconCheck /> : <IconCross />}
                    </span>
                )}
            </div>
            {prompt && <div className={styles.prompt}>{prompt}</div>}
            {children && <div className={styles.answers}>{children}</div>}
        </article>
    );
}
