import type { BaseSelectOption } from '@/shared/ui-kit/BaseSelectSingle/types';

/** Результат хука useStudentSelectOptions — опции селекта учеников для фильтров и форм. */
export interface UseStudentSelectOptionsResult {
    options: ReadonlyArray<BaseSelectOption>;
    isLoading: boolean;
}
