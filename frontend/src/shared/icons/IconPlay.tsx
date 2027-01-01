import type { IconProps } from './types';

// «Пройти» — треугольник запуска: начало тренировки по словарю.
export function IconPlay({ className, width = 24, height = 24, title }: IconProps) {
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
            <path d="M17 12L36 24L17 36Z" />
        </svg>
    );
}
