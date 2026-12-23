import type { ReactNode } from 'react';

import styles from './AuthLayout.module.scss';

interface AuthLayoutProps {
    title: string;
    children: ReactNode;
    // Ссылки-навигация над каркасом формы
    navLinks?: ReactNode;
    // Дополнительный контент под формой (например, текст успеха)
    notice?: ReactNode;
    error?: string | null;
}

// Единый лэйаут всех страниц авторизации:
// белый заголовок сверху, ссылки-навигация над каркасом формы, служебные тексты — под формой.
export function AuthLayout({ title, children, navLinks, notice, error }: AuthLayoutProps) {
    return (
        <div className={styles.page}>
            <h1 className={styles.title}>{title}</h1>

            {navLinks && <div className={styles.navLinks}>{navLinks}</div>}

            <div className={styles.content}>
                {children}
            </div>

            {notice && <div className={styles.infoText}>{notice}</div>}
            {error && <div className={styles.error}>{error}</div>}
        </div>
    );
}
