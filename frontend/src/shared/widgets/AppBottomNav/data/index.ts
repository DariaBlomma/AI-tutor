import { IconBank, IconCourses, IconGrammar, IconHome, IconProfile, IconReports, IconHomework } from '@/shared/icons';
import type { AppBottomNavItem } from '../types';

// Статичные данные нижней навигации приложения.
export const APP_BOTTOM_NAV_ITEMS: AppBottomNavItem[] = [
    { id: 'home', label: 'Главная', Icon: IconHome, to: "/" },
    { id: 'courses', label: 'Курсы', Icon: IconCourses, to: '/courses' },
    { id: 'grammar', label: 'Грамматика', Icon: IconGrammar, to: '/grammar' },
    { id: 'homework', label: 'ДЗ', Icon: IconHomework, to: "/reports" },
    { id: 'reports', label: 'Отчёты', Icon: IconReports, to: "/reports" },
    { id: 'bank', label: 'Банк заданий', Icon: IconBank, to: "/tasks-bank" },
    { id: 'profile', label: 'Профиль', Icon: IconProfile, to: "/profile" },
];
