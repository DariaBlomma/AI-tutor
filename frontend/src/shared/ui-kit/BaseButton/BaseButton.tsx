import type { BaseButtonProps } from './types';

import styles from './BaseButton.module.scss';

// Основная кнопка проекта (градиентная). onClick не обязателен: выключенная кнопка-заглушка
// (фича ещё не готова) обходится без обработчика.
export function BaseButton({ children, onClick, disabled = false, type = 'button', className }: BaseButtonProps) {
    return (
        <button
            type={type}
            className={`${styles.button} ${className ?? ''}`}
            disabled={disabled}
            onClick={onClick}
        >
            {children}
        </button>
    );
}
