import type { ReactNode } from 'react';
import type { StudentWorkCard } from '@/student/types/models';

/** Секция списка работ на главной ученика. */
export interface StudentSectionProps {
    title: string;
    count: number;
    children: ReactNode;
}

/** Список работ на главной ученика: «Нужно сделать» и «Новые задания». */
export interface StudentAssignmentListProps {
    block1: StudentWorkCard[]; // «Нужно сделать»
    block2: StudentWorkCard[]; // «Новые задания»
    isLoading: boolean;
}
