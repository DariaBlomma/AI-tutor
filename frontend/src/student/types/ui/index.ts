import type { StudentWorkCard } from '@/student/types/models/studentWorkCard.ts';
import type { ReactNode } from 'react';

export interface StudentSectionProps {
    title: string;
    count: number;
    children: ReactNode;
}

export interface StudentAssignmentListProps {
    block1: StudentWorkCard[]; // «Нужно сделать»
    block2: StudentWorkCard[]; // «Новые задания»
    isLoading: boolean;
}

export interface WorkExecutionViewProps {
    workId: string;
}

export type { DatePreset, DateRange } from '@/student/utils/datePresets.ts';
export type { FilterChipType } from '@/task/types/ui';
