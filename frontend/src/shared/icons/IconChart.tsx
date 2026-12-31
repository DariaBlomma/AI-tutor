import type { IconProps } from './types';

// «Статистика» — столбики диаграммы: история и статистика по словарю.
export function IconChart({ className, width = 24, height = 24, title }: IconProps) {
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
            <path d="M7 41H41" />
            <path d="M14 35V25" />
            <path d="M24 35V13" />
            <path d="M34 35V21" />
        </svg>
    );
}
