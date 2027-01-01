import type { IconProps } from './types';

// Пламя — streak (дни подряд) в списках словарей.
export function IconFlame({ className, width = 24, height = 24, title }: IconProps) {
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
            <path d="M17 29A5 5 0 0 0 22 24c0-2.76-1-4-2-6-2.144-4.286-.448-8.108 4-12 1 5 4 9.8 8 13 4 3.2 6 7 6 11a14 14 0 1 1-28 0c0-2.306.866-4.588 2-6a5 5 0 0 0 5 5z" />
        </svg>
    );
}
