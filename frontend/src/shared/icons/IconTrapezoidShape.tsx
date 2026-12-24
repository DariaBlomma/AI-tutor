import { useId } from 'react';

import type { IconProps } from './types';

// Трапеция из макета: скос слева, основание шире вершины (узкая грань сверху).
// Переиспользуется как фон кнопок (ui-kit) и каркаса форм авторизации/профиля.
export const TRAPEZOID_PATH = 'M 23 0 L 257 0 L 280 36 L 0 36 Z';

// Зеркальная трапеция: узкая грань снизу. Путь зеркалится данными (не transform),
// чтобы диагональный градиент заливки не переворачивался вместе с силуэтом.
export const TRAPEZOID_PATH_FLIPPED = 'M 23 36 L 257 36 L 280 0 L 0 0 Z';

interface IconTrapezoidShapeProps extends IconProps {
    variant?: 'filled' | 'outline';
    // Зеркальная трапеция (узкая грань книзу) — кнопки под каркасом форм авторизации
    flip?: boolean;
}

// Градиент объявляется внутри каждого экземпляра с уникальным id (useId):
// раньше он выносился отдельным компонентом на страницу, и на экранах
// авторизации ссылка url(#...) не разрешалась — кнопки оставались без заливки.
export function IconTrapezoidShape({ className, width, height, variant = 'outline', flip = false }: IconTrapezoidShapeProps) {
    const gradientId = `trapezoid-gradient-${useId()}`;

    return (
        <svg
            className={className}
            width={width}
            height={height}
            viewBox="0 0 280 36"
            preserveAspectRatio="none"
            aria-hidden="true"
        >
            {variant === 'filled' && (
                <defs>
                    <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#9D7CF2"/>
                        <stop offset="100%" stopColor="#7B5FD4"/>
                    </linearGradient>
                </defs>
            )}
            <path
                d={flip ? TRAPEZOID_PATH_FLIPPED : TRAPEZOID_PATH}
                fill={variant === 'filled' ? `url(#${gradientId})` : 'none'}
                stroke="var(--p)"
                strokeWidth="2"
                strokeLinejoin="round"
            />
        </svg>
    );
}
