import type { IconProps } from './types';

// Ученики: два человека (силуэты голов и плеч).
export function IconStudents({ className, width = 24, height = 24 }: IconProps) {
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
            {/* Задний силуэт */}
            <circle cx="31" cy="15" r="6" />
            <path d="M22 38c0-5 4-9 9-9s9 4 9 9" />
            {/* Передний силуэт */}
            <circle cx="17" cy="17" r="7" />
            <path d="M6 40c0-6 5-11 11-11s11 5 11 11" />
        </svg>
    );
}
