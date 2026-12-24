import { mapToStudentWorkCard } from '@/student/utils/dashboardUtils.ts';
import { ExecutionVariant } from '@/task/types';
import { fakeReportsAssignment } from '@/__tests__/fakeData';

describe('mapToStudentWorkCard', () => {
    it('maps executionVariant from the DTO to the card', () => {
        const card = mapToStudentWorkCard({ ...fakeReportsAssignment, executionVariant: ExecutionVariant.TEST });

        expect(card.executionVariant).toBe(ExecutionVariant.TEST);
    });

    it('normalizes missing executionVariant to null without touching other fields', () => {
        const card = mapToStudentWorkCard({ ...fakeReportsAssignment, executionVariant: undefined });

        expect(card.executionVariant).toBeNull();
        expect(card).toStrictEqual({
            id: 42,
            taskPublicId: 'T-000042',
            taskName: 'Gap fill: Present Perfect',
            status: 'COMPLETED',
            rawStatus: 'COMPLETED',
            executionVariant: null,
            deadline: '2026-12-30T18:00:00Z',
            createdAt: '2026-12-20T09:00:00Z',
            completedAt: '2026-12-22T12:30:00Z',
            levels: ['A2', 'B1'],
            taskTypes: fakeReportsAssignment.taskTypes,
            topics: fakeReportsAssignment.topics,
            mechanic: 'GAP_FILL',
            isMixed: false,
            examMechanicName: null,
            completedItems: 6,
            totalItems: 8,
        });
    });
});
