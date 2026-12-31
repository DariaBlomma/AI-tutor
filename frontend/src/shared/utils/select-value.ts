/** id → значение селекта (строка); null/undefined → пустая строка (= ничего не выбрано, как в BaseSelectSingle). */
export function idToSelectValue(id: number | null | undefined): string {
    return id === null || id === undefined ? '' : String(id);
}

/** Значение селекта → id; пустая строка (сброс) → undefined. */
export function selectValueToId(value: string): number | undefined {
    return value === '' ? undefined : Number(value);
}
