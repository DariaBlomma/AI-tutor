import { Link } from '@tanstack/react-router';
import styles from './BackLink.module.scss';

export interface BackLinkProps {
    /** Куда возвращаться. */
    to: string;
    /** Текст ссылки. */
    label: string;
    /** ARIA-метка для доступности. */
    ariaLabel?: string;
    /** Query-параметры возврата (например, ?student= для восстановления фильтра на «Отчётах»). */
    search?: Record<string, unknown>;
}

export function BackLink({ to, label, ariaLabel, search }: BackLinkProps) {
    return (
        <Link
            to={to as Parameters<typeof Link>[0]['to']}
            search={search as Parameters<typeof Link>[0]['search']}
            className={styles.backLink}
            aria-label={ariaLabel}
        >
            {'\u2190'} {label}
        </Link>
    );
}
