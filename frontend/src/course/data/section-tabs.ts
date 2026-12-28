// Табы вторичного меню внутри раздела «Курсы» (учитель): список курсов остаётся на /courses.
import type { SectionTabItem } from '@/shared/widgets/SectionTabs/types';

export const COURSE_SECTION_TABS: ReadonlyArray<SectionTabItem> = [
    { label: 'Словари', to: '/courses/dictionaries' },
    { label: 'Уроки', to: '/courses/lessons' },
];
