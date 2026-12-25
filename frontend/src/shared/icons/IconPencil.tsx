import type { IconProps } from './types';

export function IconPencil({ className, width = 18, height = 18 }: IconProps) {
    return (
        <svg
            className={className}
            width={width}
            height={height}
            viewBox="0 0 18 18"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {/* Карандаш: наклонный корпус с грифелем внизу слева */}
            <path d="M12.75 2.25a2.12 2.12 0 0 1 3 3L5.63 15.38 1.5 16.5l1.12-4.13L12.75 2.25z" />
        </svg>
    );
}
