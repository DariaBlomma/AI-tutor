import type { IconProps } from './types';

// Курс: книга/тетрадь со строчками текста.
export function IconCourses({ className, width = 24, height = 24 }: IconProps) {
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
            <rect x="10" y="6" width="28" height="36" rx="4" />
            <path d="M18 6 V42" />
            <path d="M24 16 H32" />
            <path d="M24 24 H32" />
            <path d="M24 32 H29" />
        </svg>
    );
}
