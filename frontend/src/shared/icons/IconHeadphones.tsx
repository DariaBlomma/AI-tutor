import type { IconProps } from './types';

// «Проверить произношение» — наушники: прослушать записи ученика и отметить верно/неверно.
export function IconHeadphones({ className, width = 24, height = 24, title }: IconProps) {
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
            <path d="M8 26v-2a16 16 0 0 1 32 0v2" />
            <rect x="6" y="26" width="10" height="14" rx="4" />
            <rect x="32" y="26" width="10" height="14" rx="4" />
        </svg>
    );
}
