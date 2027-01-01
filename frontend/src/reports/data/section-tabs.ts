// Табы вторичного меню внутри раздела «ДЗ» (ученик): «Задания» — текущая страница /reports.
import { DICTIONARY_STUDENT_LIST_ROUTE } from '@/dictionary/data';
import type { SectionTabItem } from '@/shared/widgets/SectionTabs/types';

export const STUDENT_HOMEWORK_TABS: ReadonlyArray<SectionTabItem> = [
    { label: 'Задания', to: '/reports' },
    { label: 'Словари', to: DICTIONARY_STUDENT_LIST_ROUTE },
];
