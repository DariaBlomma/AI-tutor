import { buildReportsWorkQueryParams } from '@/reports/utils/reportsWorkQueryParams.ts';
import { ExecutionVariant } from '@/task/types';

describe('buildReportsWorkQueryParams', () => {
    it('appends executionVariant when set', () => {
        const params = buildReportsWorkQueryParams({ page: 0, size: 100, executionVariant: ExecutionVariant.TEST });

        expect(params).toStrictEqual({
            page: '0',
            size: '100',
            executionVariant: 'TEST',
        });
    });

    it('omits executionVariant when null (any variants)', () => {
        const params = buildReportsWorkQueryParams({ page: 0, size: 100, executionVariant: null });

        expect(params).toStrictEqual({ page: '0', size: '100' });
        expect('executionVariant' in params).toBe(false);
    });

    it('omits executionVariant when filter object is empty', () => {
        const params = buildReportsWorkQueryParams();

        expect(params).toStrictEqual({ page: '0', size: '100' });
    });

    it('keeps other filters alongside executionVariant', () => {
        const params = buildReportsWorkQueryParams({
            page: 2,
            size: 50,
            status: 'COMPLETED',
            executionVariant: ExecutionVariant.TRAINING,
        });

        expect(params).toStrictEqual({
            page: '2',
            size: '50',
            status: 'COMPLETED',
            executionVariant: 'TRAINING',
        });
    });
});
