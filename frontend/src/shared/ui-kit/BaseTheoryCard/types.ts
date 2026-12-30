/** Универсальная карточка теории «картинка + подпись» (общие стили .block/.image/.paragraph). */
export interface BaseTheoryCardProps {
    /** URL картинки (уже с токеном — toImageUrl). */
    src: string;
    alt: string;
    /** Подпись под картинкой (необязательно; пустая/пробельная — не выводится). */
    caption?: string;
}
