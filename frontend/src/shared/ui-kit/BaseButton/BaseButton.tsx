import type { BaseButtonProps } from './types';

import styles from './BaseButton.module.scss';

// Основная кнопка проекта (градиентная; вариант outline — прозрачная с рамкой). onClick не обязателен:
// выключенная кнопка-заглушка (фича ещё не готова) обходится без обработчика.
export function BaseButton({
    children,
    onClick,
    disabled = false,
    type = 'button',
    className,
    variant = 'primary',
}: BaseButtonProps) {
    return (
        <button
            type={type}
            className={`${styles.button} ${variant === 'outline' ? styles.outline : ''} ${className ?? ''}`}
            disabled={disabled}
            onClick={onClick}
        >
            {children}
        </button>
    );
}
