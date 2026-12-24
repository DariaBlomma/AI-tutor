import {
    EXECUTION_VARIANT_FILTER_LABELS,
    EXECUTION_VARIANT_LABELS,
    EXECUTION_VARIANT_VALUES,
    isControlWork,
} from '@/task/utils';
import { ExecutionVariant } from '@/task/types';

describe('isControlWork', () => {
    it('returns true only for TEST variant', () => {
        expect(isControlWork(ExecutionVariant.TEST)).toBe(true);
    });

    it('returns false for TRAINING variant', () => {
        expect(isControlWork(ExecutionVariant.TRAINING)).toBe(false);
    });

    it('returns false for missing variant', () => {
        expect(isControlWork(null)).toBe(false);
        expect(isControlWork(undefined)).toBe(false);
    });
});

describe('EXECUTION_VARIANT_VALUES', () => {
    it('contains every enum value exactly once', () => {
        const enumValues = Object.values(ExecutionVariant);
        expect(EXECUTION_VARIANT_VALUES).toStrictEqual(enumValues);
        expect(new Set(EXECUTION_VARIANT_VALUES).size).toBe(enumValues.length);
    });
});

describe('EXECUTION_VARIANT_LABELS', () => {
    it('has a label for every variant', () => {
        expect(Object.keys(EXECUTION_VARIANT_LABELS).sort()).toStrictEqual(
            Object.values(ExecutionVariant).sort(),
        );
    });

    it('maps TEST to the control work label', () => {
        expect(EXECUTION_VARIANT_LABELS[ExecutionVariant.TEST]).toBe('Контрольная работа');
        expect(EXECUTION_VARIANT_LABELS[ExecutionVariant.TRAINING]).toBe('Тренировочный');
    });
});

describe('EXECUTION_VARIANT_FILTER_LABELS', () => {
    it('has a filter option label for every variant', () => {
        expect(Object.keys(EXECUTION_VARIANT_FILTER_LABELS).sort()).toStrictEqual(
            Object.values(ExecutionVariant).sort(),
        );
        expect(EXECUTION_VARIANT_FILTER_LABELS[ExecutionVariant.TRAINING]).toBe('Только тренировка');
        expect(EXECUTION_VARIANT_FILTER_LABELS[ExecutionVariant.TEST]).toBe('Только контрольная');
    });
});
