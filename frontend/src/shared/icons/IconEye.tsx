import type { IconProps } from './types';

/** Глаз — «открыть/просмотреть» в списке словарей. */
export function IconEye({ className, width = 24, height = 24, title }: IconProps) {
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
            {/* Миндалевидный контур глаза */}
            <path d="M4 24s7-12 20-12 20 12 20 12-7 12-20 12S4 24 4 24z" />
            {/* Зрачок */}
            <circle cx="24" cy="24" r="6" />
        </svg>
    );
}
