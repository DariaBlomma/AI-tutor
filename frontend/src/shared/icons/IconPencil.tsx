import type { IconProps } from './types';

/** Карандаш — «редактировать». Глиф в общей системе 48×48 (strokeWidth 2, как у всех иконок):
 *  прежний 18×18 при той же толщине линии давал штрих в ~2,7 раза жирнее остальных. */
export function IconPencil({ className, width = 24, height = 24, title }: IconProps) {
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
            aria-hidden={!title}
            role={title ? 'img' : undefined}
        >
            {title && <title>{title}</title>}
            {/* Карандаш: наклонный корпус с грифелем внизу слева (масштаб прежнего 18×18). */}
            <path d="M34 6a5.7 5.7 0 0 1 8 8L15 41 4 44l3-11L34 6z" />
        </svg>
    );
}
