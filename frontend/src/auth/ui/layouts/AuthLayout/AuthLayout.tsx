import type { ReactNode } from 'react';

import styles from './AuthLayout.module.scss';

interface AuthLayoutProps {
    title: string;
    children: ReactNode;
    // Ссылки-навигация в футере страницы авторизации
    footer?: ReactNode;
    // Дополнительный контент между формой и футером (например, текст успеха)
    notice?: ReactNode;
    error?: string | null;
}

// Единый лэйаут всех страниц авторизации:
// белый заголовок сверху, каркас формы по центру, ссылки внизу.
export function AuthLayout({ title, children, footer, notice, error }: AuthLayoutProps) {
    return (
        <div className={styles.page}>
            <h1 className={styles.title}>{title}</h1>

            <div className={styles.content}>
                {children}
            </div>

            {footer && <div className={styles.footerLinks}>{footer}</div>}
            {notice && <div className={styles.infoText}>{notice}</div>}
            {error && <div className={styles.error}>{error}</div>}
        </div>
    );
}
