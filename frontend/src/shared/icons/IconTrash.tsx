import type { IconProps } from './types';

/** Корзина — «удалить». Глиф в общей системе 48×48 (strokeWidth 2, как у всех иконок):
 *  прежний 18×18 при той же толщине линии давал штрих в ~2,7 раза жирнее остальных. */
export function IconTrash({ className, width = 24, height = 24 }: IconProps) {
    return (
        <svg
            className={className}
            width={width}
            height={height}
            viewBox="0 0 48 48"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {/* Корзина: крышка, корпус с ручкой и две вертикальные насечки внутри (масштаб прежнего 18×18). */}
            <path d="M6 12h36" />
            <path d="M38 12v28a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V12m6 0V8a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v4" />
            <path d="M20 22v12M28 22v12" />
        </svg>
    );
}
