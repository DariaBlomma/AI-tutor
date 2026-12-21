/**
 * Палитра разметки ошибок устной части ЕГЭ (легенда цветов). Один источник для
 * тулбара rich-text редактора (withColorPalette), легенды SpeakingMarkupLegend
 * и whitelist показа (parseRichText пропускает span только с этими цветами).
 * Палитра — стандартная Word-разметка (решение пользователя, 21.12.2026).
 */
export interface RichTextColorOption {
    /** HEX цвета (как в style="color: ..."). */
    value: string;
    /** Подпись в легенде. */
    label: string;
}

export const RICH_TEXT_COLORS: ReadonlyArray<RichTextColorOption> = [
    { value: '#00B050', label: 'Ярко-зелёный — произношение, сильная ошибка (нарушает смысл)' },
    { value: '#92D050', label: 'Светло-зелёный — произношение, слабая ошибка (не критично)' },
    { value: '#0070C0', label: 'Синий — лексические ошибки' },
    { value: '#FF0000', label: 'Красный — грамматические ошибки' },
];
