import type { IconProps } from './types';

export function IconTrash({ className, width = 18, height = 18 }: IconProps) {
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
            {/* Корзина: крышка, корпус с ручкой и две вертикальные насечки внутри */}
            <path d="M2.25 4.5h13.5" />
            <path d="M14.25 4.5v10.5a1.5 1.5 0 0 1-1.5 1.5H5.25a1.5 1.5 0 0 1-1.5-1.5V4.5m2.25 0V3a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 12 3v1.5" />
            <path d="M7.5 8.25v4.5M10.5 8.25v4.5" />
        </svg>
    );
}
