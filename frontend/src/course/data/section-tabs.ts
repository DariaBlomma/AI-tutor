// Табы вторичного меню внутри раздела «Курсы» (учитель): сам список курсов — таб «Курсы».
import type { SectionTabItem } from '@/shared/widgets/SectionTabs/types';

export const COURSE_SECTION_TABS: ReadonlyArray<SectionTabItem> = [
    { label: 'Словари', to: '/courses/dictionaries' },
    { label: 'Теория', to: '/courses/theory' },
    { label: 'Курсы', to: '/courses' },
];
