// Типы виджета нижней навигации приложения.

import type { IconProps } from '@/shared/icons';

// 'grammar' остаётся в union: страницы /grammar живут без пункта меню, но с активной зоной
// (сайдбар виден, ни один пункт не подсвечен). 'reports' в меню учителя нет — отчёты
// внутри раздела «Ученики» (id 'students').
export type AppBottomNavActive =
    | 'home'
    | 'courses'
    | 'grammar'
    | 'bank'
    | 'students'
    | 'profile'
    | 'homework';

export interface AppBottomNavItem {
    id: AppBottomNavActive;
    label: string;
    Icon: (props: IconProps) => React.JSX.Element;
    to: string
}

export interface AppBottomNavProps {
    active: AppBottomNavActive;
    /** Пункты, которые нужно скрыть (напр. «bank» для ученика — раздел доступен только учителю). */
    hiddenIds?: AppBottomNavActive[];
}
