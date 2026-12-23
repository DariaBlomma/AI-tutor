import type { FormEvent, ReactNode } from 'react';

import { IconTrianglesFrame } from '@/shared/icons';

import styles from './AuthTriangleFormLayout.module.scss';

interface AuthTriangleFormLayoutProps {
    onSubmit: (e: FormEvent) => void;
    // Кнопка-трапеция под нижним треугольником
    button: ReactNode;
    children: ReactNode;
}

// Каркас форм авторизации по мотивам страницы логина:
// SVG с двумя треугольниками (вершины смотрят друг на друга),
// кнопка-трапеция под нижним треугольником, поля — внутри треугольников.
// Треугольный каркас вынесен в shared/icons/IconTrianglesFrame (переиспользуется в профиле).
export function AuthTriangleFormLayout({ onSubmit, button, children }: AuthTriangleFormLayoutProps) {
    return (
        <form className={styles.wrap} onSubmit={onSubmit}>
            <IconTrianglesFrame className={styles.triSvg}/>

            <div className={styles.btnBottom}>{button}</div>

            {children}
        </form>
    );
}
