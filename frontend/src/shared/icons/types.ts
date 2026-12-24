export interface IconProps {
    /** Ширина иконки, px (по умолчанию 24) — размер задаётся извне. */
    width?: number;
    /** Высота иконки, px (по умолчанию 24) — размер задаётся извне. */
    height?: number;
    className?: string;
    /** Всплывающая подсказка (svg <title>); опционально. */
    title?: string;
}
