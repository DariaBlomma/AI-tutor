import type { FormEvent, ReactNode } from 'react';

import { TriangleFrame } from '@/shared/ui-kit/TriangleFrame/TriangleFrame';

import styles from './AuthTriangleFormLayout.module.scss';

interface AuthTriangleFormLayoutProps {
    onSubmit: (e: FormEvent) => void;
    // Кнопка-трапеция под нижним треугольником
    button: ReactNode;
    // Контент верхнего треугольника — поток внутри зоны каркаса
    top: ReactNode;
    // Контент нижнего треугольника — поток внутри зоны каркаса
    bottom?: ReactNode;
}

// Каркас форм авторизации по мотивам страницы логина: TriangleFrame (зоны-рамки по
// геометрии треугольников, контент внутри зон — обычный поток) и кнопка-трапеция
// оверлеем под нижним треугольником.
export function AuthTriangleFormLayout({ onSubmit, button, top, bottom }: AuthTriangleFormLayoutProps) {
    return (
        <form className={styles.wrap} onSubmit={onSubmit}>
            <TriangleFrame top={top} bottom={bottom}>
                <div className={styles.btnBottom}>{button}</div>
            </TriangleFrame>
        </form>
    );
}
