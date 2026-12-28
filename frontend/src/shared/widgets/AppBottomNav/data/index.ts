import { IconBank, IconCourses, IconHome, IconProfile, IconHomework, IconStudents } from '@/shared/icons';
import type { AppBottomNavItem } from '../types';

// Основное меню приложения (сайдбар на десктопе, нижняя навигация на мобильном).
// Учитель: Главная, Курсы, Ученики (внутри — табы Отчеты/Профили), Банк заданий, Профиль
// (hiddenIds скрывает ДЗ). Ученик: Главная, ДЗ, Курсы, Профиль (hiddenIds скрывают
// Ученики и Банк). «Грамматика» из меню убрана — страницы /grammar живут в коде.
export const APP_BOTTOM_NAV_ITEMS: AppBottomNavItem[] = [
    { id: 'home', label: 'Главная', Icon: IconHome, to: '/' },
    { id: 'homework', label: 'ДЗ', Icon: IconHomework, to: '/reports' },
    { id: 'courses', label: 'Курсы', Icon: IconCourses, to: '/courses' },
    { id: 'students', label: 'Ученики', Icon: IconStudents, to: '/teacher/students' },
    { id: 'bank', label: 'Банк заданий', Icon: IconBank, to: '/tasks-bank' },
    { id: 'profile', label: 'Профиль', Icon: IconProfile, to: '/profile' },
];
