import shared from './BaseTheoryCard.module.scss';
import type { BaseTheoryCardProps } from './types';

// Универсальная карточка теории «картинка + подпись» (подпись необязательна, серым).
// Используется блоками теории грамматики и секцией THEORY в уроках. Без логики.
export function BaseTheoryCard({ src, alt, caption }: BaseTheoryCardProps) {
    return (
        <div className={shared.block}>
            <img src={src} alt={alt} className={shared.image} />
            {caption && caption.trim() !== '' && (
                <p className={shared.paragraph}>{caption}</p>
            )}
        </div>
    );
}
