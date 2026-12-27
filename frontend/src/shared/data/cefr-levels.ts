/** com.aitutor.backend.enums.CefrLevel — уровень CEFR (банк заданий, уроки каталога). */
export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

/** Варианты уровня языка для селектов/фильтров (enum CefrLevel; подписи = сами значения). */
export const CEFR_LEVEL_OPTIONS: Array<{ value: CefrLevel; label: string }> = [
    { value: 'A1', label: 'A1' },
    { value: 'A2', label: 'A2' },
    { value: 'B1', label: 'B1' },
    { value: 'B2', label: 'B2' },
    { value: 'C1', label: 'C1' },
];
