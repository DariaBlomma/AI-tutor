// Табы вторичного меню внутри раздела «ДЗ» (ученик): «Задания» — текущая страница /reports.
import type { SectionTabItem } from '@/shared/widgets/SectionTabs/types';

export const STUDENT_HOMEWORK_TABS: ReadonlyArray<SectionTabItem> = [
    { label: 'Задания', to: '/reports' },
    { label: 'Словари', to: '/reports/dictionaries' },
];
