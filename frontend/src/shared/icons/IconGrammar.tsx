import type { IconProps } from './types';

// Грамматика: буква «A».
export function IconGrammar({ className, width = 24, height = 24 }: IconProps) {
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
            <path d="M14 36 L24 12 L34 36" />
            <path d="M18.5 27 H29.5" />
        </svg>
    );
}
