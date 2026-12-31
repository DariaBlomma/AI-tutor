/**
 * Разбор целочисленного id из search-параметра роута (validateSearch): корректное целое число > 0 — id,
 * во всех остальных случаях — undefined (фильтр сброшен).
 * Внимание: TanStack Router прогоняет через validateSearch и исходящий search при navigate,
 * поэтому здесь допустим и уже разобранный числовой id — иначе параметр молча теряется из URL.
 */
export function parseIdSearchParam(value: unknown): number | undefined {
    if (typeof value !== 'string' && typeof value !== 'number') return undefined;
    const parsed = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
    return typeof parsed === 'number' && Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}
