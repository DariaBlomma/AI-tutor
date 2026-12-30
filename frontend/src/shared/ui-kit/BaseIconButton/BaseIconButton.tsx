import type { BaseIconButtonProps } from './types';

import styles from './BaseIconButton.module.scss';

// Универсальная иконочная кнопка-квадрат (карандаш/корзина в карточках, как в банке
// заданий): иконка передаётся children, подпись — label (title + aria-label).
export function BaseIconButton({ children, label, isDanger = false, disabled = false, onClick }: BaseIconButtonProps) {
    return (
        <button
            type="button"
            className={[styles.button, isDanger ? styles.danger : ''].join(' ')}
            title={label}
            aria-label={label}
            disabled={disabled}
            onClick={onClick}
        >
            {children}
        </button>
    );
}
