// Типы виджета нижней навигации приложения.

import type { IconProps } from '@/shared/icons';

// 'reports' в меню учителя нет — отчёты внутри раздела «Ученики» (id 'students').
// 'grammar' удалён из union вместе со статическими страницами /grammar.
export type AppBottomNavActive =
    | 'home'
    | 'courses'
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
