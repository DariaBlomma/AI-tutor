import type { IconProps } from './types';

/** Буфер обмена/чек-лист — маркер контрольной работы в списке назначений и таблицах отчётов. */
export function IconClipboard({ className, width = 24, height = 24, title }: IconProps) {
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
            <path d="M17 9 H13 A3 3 0 0 0 10 12 V39 A3 3 0 0 0 13 42 H35 A3 3 0 0 0 38 39 V12 A3 3 0 0 0 35 9 H31" />
            <rect x="17" y="6" width="14" height="7" rx="2" />
            <path d="M17 23 L20 26 L26 20 M17 33 H31" />
        </svg>
    );
}
