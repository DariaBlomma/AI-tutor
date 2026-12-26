import { ASSIGNMENT_DATE_KIND_BY_STATUS, AssignmentDateKind, UITaskStatus } from '@/task/utils';

describe('ASSIGNMENT_DATE_KIND_BY_STATUS', () => {
    it('shows the assignment date for New and Assigned', () => {
        expect(ASSIGNMENT_DATE_KIND_BY_STATUS[UITaskStatus.NEW]).toBe(AssignmentDateKind.ASSIGNED);
        expect(ASSIGNMENT_DATE_KIND_BY_STATUS[UITaskStatus.ASSIGNED]).toBe(AssignmentDateKind.ASSIGNED);
    });

    it('shows the deadline for Deadline soon, In progress, Pending review, Needs revision and Overdue', () => {
        expect(ASSIGNMENT_DATE_KIND_BY_STATUS[UITaskStatus.URGENT]).toBe(AssignmentDateKind.DEADLINE);
        expect(ASSIGNMENT_DATE_KIND_BY_STATUS[UITaskStatus.IN_PROGRESS]).toBe(AssignmentDateKind.DEADLINE);
        expect(ASSIGNMENT_DATE_KIND_BY_STATUS[UITaskStatus.PENDING_REVIEW]).toBe(AssignmentDateKind.DEADLINE);
        expect(ASSIGNMENT_DATE_KIND_BY_STATUS[UITaskStatus.NEEDS_REVISION]).toBe(AssignmentDateKind.DEADLINE);
        expect(ASSIGNMENT_DATE_KIND_BY_STATUS[UITaskStatus.OVERDUE]).toBe(AssignmentDateKind.DEADLINE);
    });

    it('shows the completion date for Completed', () => {
        expect(ASSIGNMENT_DATE_KIND_BY_STATUS[UITaskStatus.COMPLETED]).toBe(AssignmentDateKind.COMPLETED);
    });

    it('covers every UI status (exactly one date per card)', () => {
        expect(Object.keys(ASSIGNMENT_DATE_KIND_BY_STATUS).sort())
            .toStrictEqual(Object.values(UITaskStatus).sort());
    });
});
