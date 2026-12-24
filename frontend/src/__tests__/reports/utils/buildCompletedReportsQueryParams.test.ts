import { buildCompletedReportsQueryParams } from '@/reports/utils/buildCompletedReportsQueryParams.ts';
import { ExecutionVariant } from '@/task/types';

describe('buildCompletedReportsQueryParams', () => {
    it('appends executionVariant when set', () => {
        const params = buildCompletedReportsQueryParams({
            completedAtFrom: '2026-12-01T00:00:00Z',
            completedAtTo: '2026-12-31T23:59:59Z',
            executionVariant: ExecutionVariant.TEST,
        });

        expect(params).toStrictEqual({
            completedAtFrom: '2026-12-01T00:00:00Z',
            completedAtTo: '2026-12-31T23:59:59Z',
            executionVariant: 'TEST',
        });
    });

    it('omits executionVariant when null (any variants)', () => {
        const params = buildCompletedReportsQueryParams({
            completedAtFrom: '2026-12-01T00:00:00Z',
            executionVariant: null,
        });

        expect(params).toStrictEqual({ completedAtFrom: '2026-12-01T00:00:00Z' });
        expect('executionVariant' in params).toBe(false);
    });

    it('returns empty params for an empty query', () => {
        expect(buildCompletedReportsQueryParams({})).toStrictEqual({});
    });
});
