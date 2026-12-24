import { ExecutionVariant } from '@/task/types';

/** Подписи вариантов выполнения для переключателя в модалке назначения. */
export const EXECUTION_VARIANT_LABELS: Record<ExecutionVariant, string> = {
    [ExecutionVariant.TRAINING]: 'Тренировочный',
    [ExecutionVariant.TEST]: 'Контрольная работа',
};

/** Подписи опций дропдауна-фильтра в отчётах. */
export const EXECUTION_VARIANT_FILTER_LABELS: Record<ExecutionVariant, string> = {
    [ExecutionVariant.TRAINING]: 'Только тренировка',
    [ExecutionVariant.TEST]: 'Только контрольная',
};

/** Все значения enum в стабильном порядке (для переключателя). */
export const EXECUTION_VARIANT_VALUES: readonly ExecutionVariant[] = Object.values(ExecutionVariant);

/** Контрольная ли работа (маркер в отчётах показываем только контрольным). */
export function isControlWork(variant: ExecutionVariant | null | undefined): boolean {
    return variant === ExecutionVariant.TEST;
}
