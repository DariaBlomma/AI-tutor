import { Link, useLocation } from '@tanstack/react-router';

import type { SectionTabsProps } from './types';

import styles from './SectionTabs.module.scss';

// Вторичное меню раздела — табы сверху (одинаково на мобильном и десктопе).
// Активный таб: точное совпадение пути, иначе самый длинный префикс (страницы раздела).
export function SectionTabs({ items, search }: SectionTabsProps) {
    const pathname = useLocation({ select: (location) => location.pathname });

    const activeTo =
        items.find((item) => item.to === pathname)?.to
        ?? items
            .filter((item) => item.to !== '/' && pathname.startsWith(`${item.to}/`))
            .sort((a, b) => b.to.length - a.to.length)[0]?.to;

    return (
        <nav className={styles.tabs} aria-label="Раздел">
            {items.map((item) => (
                <Link
                    key={item.to}
                    to={item.to}
                    search={search}
                    className={`${styles.tab} ${item.to === activeTo ? styles.active : ''}`}
                >
                    {item.label}
                </Link>
            ))}
        </nav>
    );
}
