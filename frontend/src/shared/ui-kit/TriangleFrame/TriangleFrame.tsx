import type { ReactNode } from 'react';

import { IconTrianglesFrame } from '@/shared/icons';

import styles from './TriangleFrame.module.scss';

interface TriangleFrameProps {
    // Статический контент верхнего треугольника — поток внутри зоны каркаса.
    top: ReactNode;
    // Статический контент нижнего треугольника.
    bottom?: ReactNode;
    // Оверлеи поверх каркаса (кнопки, бейджи) — позиционируются абсолютами относительно рамки.
    children?: ReactNode;
}

// Каркас из двух треугольников (shared/icons/IconTrianglesFrame) с зонами контента.
// Сами зоны — абсолютные рамки по геометрии каркаса, а их содержимое — обычный
// статический поток (флекс/паддинги): контент центрируется зоной и не знает про
// пиксельные отступы от углов. Оверлеи (children) живут абсолютами поверх рамки.
export function TriangleFrame({ top, bottom, children }: TriangleFrameProps) {
    return (
        <div className={styles.wrap}>
            <IconTrianglesFrame className={styles.frameSvg}/>

            <div className={styles.topZone}>{top}</div>
            {bottom !== undefined && <div className={styles.bottomZone}>{bottom}</div>}

            {children}
        </div>
    );
}
