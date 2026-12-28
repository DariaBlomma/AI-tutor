import { Link } from '@tanstack/react-router';

import type { BreadcrumbsProps } from './types';

import styles from './Breadcrumbs.module.scss';

// Хлебные крошки: цепочка «раздел → страница»; элемент без to — текущая страница.
export function Breadcrumbs({ items }: BreadcrumbsProps) {
    return (
        <nav className={styles.nav} aria-label="Хлебные крошки">
            {items.map((item, index) => (
                <span key={`${item.label}-${index}`} className={styles.item}>
                    {index > 0 && (
                        <span className={styles.separator} aria-hidden="true">
                            /
                        </span>
                    )}
                    {item.to ? (
                        <Link to={item.to} className={styles.link}>
                            {item.label}
                        </Link>
                    ) : (
                        <span className={styles.current}>{item.label}</span>
                    )}
                </span>
            ))}
        </nav>
    );
}
