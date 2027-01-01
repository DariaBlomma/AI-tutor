import type { ReactNode } from 'react';

export interface BaseButtonProps {
    children: ReactNode;
    onClick?: () => void;
    disabled?: boolean;
    type?: 'button' | 'submit';
    /** Дополнительный класс к кнопке. */
    className?: string;
    /** Вид: primary — градиентная (по умолчанию), outline — прозрачная с рамкой («Отмена»). */
    variant?: 'primary' | 'outline';
}
