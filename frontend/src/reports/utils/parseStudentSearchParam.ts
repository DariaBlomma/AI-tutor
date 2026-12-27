/**
 * Разбор параметра ?student= из URL страницы «Отчёты» (validateSearch роута /reports):
 * корректное целое число > 0 — id ученика, во всех остальных случаях — undefined (фильтр сброшен).
 * Внимание: TanStack Router прогоняет через validateSearch и исходящий search при navigate,
 * поэтому здесь допустим и уже разобранный числовой student — иначе параметр молча теряется
 * из URL при смене ученика (проверено тестом роута /reports).
 */
export function parseStudentSearchParam(value: unknown): number | undefined {
    if (typeof value !== 'string' && typeof value !== 'number') return undefined;
    const parsed = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
    return typeof parsed === 'number' && Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}
