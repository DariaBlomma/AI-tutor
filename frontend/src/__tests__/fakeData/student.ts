import { ExecutionVariant } from '@/task/types';
import type { ReportsAssignmentResponse } from '@/reports/types';
import type { RecordingFlow } from '@/task/types';

/** Полный fake ReportsAssignmentResponse (зеркало StudentWorkResponse) для тестов карточек. */
export const fakeReportsAssignment: ReportsAssignmentResponse = {
    id: 42,
    taskId: 11,
    taskPublicId: 'T-000042',
    taskName: 'Gap fill: Present Perfect',
    status: 'COMPLETED',
    executionVariant: ExecutionVariant.TRAINING,
    deadline: '2026-12-30T18:00:00Z',
    createdAt: '2026-12-20T09:00:00Z',
    startedAt: '2026-12-21T10:00:00Z',
    completedAt: '2026-12-22T12:30:00Z',
    levels: ['A2', 'B1'],
    taskTypes: [{ id: 1, name: 'Лексика', description: null, isActive: true }],
    topics: [{ id: 3, name: 'Спорт' }],
    mechanic: 'GAP_FILL',
    isMixed: false,
    examMechanicName: null,
    completedItems: 6,
    totalItems: 8,
};

/** Полный fake StudentBrief (GET /api/teacher/students) для тестов отображения учеников. */
export const fakeStudentBrief = {
    id: 7,
    userName: 'anna.petrova',
    firstName: 'Анна',
    lastName: 'Петрова',
    email: 'anna@example.com',
};

/** Полный fake RecordingFlow — монолог в тренировке: запись сразу по кнопке, лимит 2:05. */
export const fakeRecordingFlow: RecordingFlow = {
    isExam: false,
    maxSeconds: 125,
    prepareSeconds: 0,
    canFinishEarly: true,
    endsWithTaskAudio: false,
};
