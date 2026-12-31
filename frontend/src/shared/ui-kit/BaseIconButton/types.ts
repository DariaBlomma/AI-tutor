import type { ReactNode } from 'react';

/** Иконочная кнопка-квадрат (карандаш/корзина в карточках курсов, уроков и банка). */
export interface BaseIconButtonProps {
    /** Иконка (IconPencil/IconTrash и т.п.) — обычно 12–16px. */
    children: ReactNode;
    /** Подпись: title и aria-label. */
    label: string;
    /** Опасное действие (удаление) — красная гамма. */
    isDanger?: boolean;
    /** Заблокированная кнопка (например, перемещение на краю списка). */
    disabled?: boolean;
    /** Не обязателен у выключенной кнопки-заглушки (действие ещё не готово). */
    onClick?: () => void;
}
