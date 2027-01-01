/**
 * Разбор параметра ?student= из URL страницы «Отчёты» (validateSearch роутов /reports):
 * корректное целое число > 0 — id ученика, во всех остальных случаях — undefined (фильтр сброшен).
 * Внимание: TanStack Router прогоняет через validateSearch и исходящий search при navigate,
 * поэтому допустим и уже разобранный числовой student — иначе параметр молча теряется
 * из URL при смене ученика (проверено тестом роута /reports). Логика — общая parseIdSearchParam.
 */
import { parseIdSearchParam } from '@/shared/utils';

export function parseStudentSearchParam(value: unknown): number | undefined {
    return parseIdSearchParam(value);
}
