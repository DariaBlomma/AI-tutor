import { resolveAssignmentDate } from '@/reports/utils';
import { UITaskStatus } from '@/task/utils';
import type { AssignmentDateSource } from '@/task/utils';

const FAKE_DATES: AssignmentDateSource = {
    deadline: '2027-01-20T23:59:59',
    createdAt: '2027-01-05T10:00:00',
    completedAt: '2027-01-15T18:30:00',
};

function fakeDates(override: Partial<AssignmentDateSource>): AssignmentDateSource {
    return { ...FAKE_DATES, ...override };
}

describe('resolveAssignmentDate', () => {
    it('returns the assignment date for New and Assigned', () => {
        expect(resolveAssignmentDate(UITaskStatus.NEW, FAKE_DATES)).toBe('5 января 2027');
        expect(resolveAssignmentDate(UITaskStatus.ASSIGNED, FAKE_DATES)).toBe('5 января 2027');
    });

    it('returns the deadline for Deadline soon, In progress, Pending review, Needs revision and Overdue', () => {
        expect(resolveAssignmentDate(UITaskStatus.URGENT, FAKE_DATES)).toBe('до 20 января');
        expect(resolveAssignmentDate(UITaskStatus.IN_PROGRESS, FAKE_DATES)).toBe('до 20 января');
        expect(resolveAssignmentDate(UITaskStatus.PENDING_REVIEW, FAKE_DATES)).toBe('до 20 января');
        expect(resolveAssignmentDate(UITaskStatus.NEEDS_REVISION, FAKE_DATES)).toBe('до 20 января');
        expect(resolveAssignmentDate(UITaskStatus.OVERDUE, FAKE_DATES)).toBe('до 20 января');
    });

    it('returns the completion date for Completed', () => {
        expect(resolveAssignmentDate(UITaskStatus.COMPLETED, FAKE_DATES)).toBe('15 января 2027');
    });

    it('falls back Completed to deadline and then to assignment date', () => {
        expect(resolveAssignmentDate(UITaskStatus.COMPLETED, fakeDates({ completedAt: null }))).toBe('до 20 января');
        expect(resolveAssignmentDate(UITaskStatus.COMPLETED, fakeDates({ completedAt: null, deadline: null })))
            .toBe('5 января 2027');
    });

    it('falls back Deadline statuses to the assignment date when the deadline is missing', () => {
        expect(resolveAssignmentDate(UITaskStatus.URGENT, fakeDates({ deadline: null }))).toBe('5 января 2027');
    });

    it('falls back Assigned statuses to the deadline when createdAt is missing', () => {
        expect(resolveAssignmentDate(UITaskStatus.NEW, fakeDates({ createdAt: undefined }))).toBe('до 20 января');
    });

    it('returns null when the status has no dates at all', () => {
        const empty: AssignmentDateSource = { deadline: null, createdAt: undefined, completedAt: null };
        expect(resolveAssignmentDate(UITaskStatus.NEW, empty)).toBeNull();
        expect(resolveAssignmentDate(UITaskStatus.COMPLETED, empty)).toBeNull();
        expect(resolveAssignmentDate(UITaskStatus.OVERDUE, empty)).toBeNull();
    });

    it('treats invalid date strings as missing dates', () => {
        expect(resolveAssignmentDate(UITaskStatus.COMPLETED, fakeDates({ completedAt: 'not-a-date' })))
            .toBe('до 20 января');
        expect(resolveAssignmentDate(UITaskStatus.OVERDUE, fakeDates({ deadline: 'not-a-date' })))
            .toBe('5 января 2027');
    });
});
