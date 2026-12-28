// Табы вторичного меню внутри раздела «Ученики» (учитель): отчёты и профили учеников.
import type { SectionTabItem } from '@/shared/widgets/SectionTabs/types';

export const TEACHER_STUDENTS_TABS: ReadonlyArray<SectionTabItem> = [
    { label: 'Отчеты', to: '/teacher/students/reports' },
    { label: 'Профили', to: '/teacher/students/profiles' },
];
