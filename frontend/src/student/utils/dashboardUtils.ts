import type { ReportsAssignmentResponse } from '@/reports/types';
import type { StudentWorkCard } from '@/student/types/models/studentWorkCard.ts';

// Преобразовать ReportsAssignmentResponse → StudentWorkCard.
export function mapToStudentWorkCard(work: ReportsAssignmentResponse): StudentWorkCard {
    return {
        id: work.id,
        taskPublicId: work.taskPublicId,
        taskName: work.taskName,
        status: work.status,
        rawStatus: work.status,
        executionVariant: work.executionVariant ?? null,
        deadline: work.deadline,
        createdAt: work.createdAt,
        completedAt: work.completedAt ?? null,
        levels: work.levels ?? null,
        taskTypes: work.taskTypes ?? null,
        topics: work.topics ?? null,
        mechanic: work.mechanic ?? null,
        isMixed: work.isMixed ?? null,
        examMechanicName: work.examMechanicName ?? null,
        completedItems: work.completedItems ?? 0,
        totalItems: work.totalItems ?? 0,
    };
}
