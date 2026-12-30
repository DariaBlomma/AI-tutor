import { toImageUrl } from '@/shared/utils';
import type { LessonTheoryBlockProps } from '@/lesson/types';

import styles from './LessonTheoryBlock.module.scss';

// Блок теории из библиотеки учителя: картинки (одна или несколько, столбцом) + описание
// рядом (снимок блока сохраняется в контенте урока; названия у блока нет). Без логики —
// тексты уроков на английском.
export function LessonTheoryBlock({ imageUrls, paragraphs }: LessonTheoryBlockProps) {
    const text = paragraphs.filter((paragraph) => paragraph.trim() !== '');

    return (
        <div className={styles.block}>
            <div className={styles.images}>
                {imageUrls.map((url) => (
                    <img key={url} src={toImageUrl(url)} alt="Theory illustration" className={styles.image} />
                ))}
            </div>
            {text.length > 0 && (
                <div className={styles.text}>
                    {text.map((paragraph) => (
                        <p key={paragraph} className={styles.paragraph}>
                            {paragraph}
                        </p>
                    ))}
                </div>
            )}
        </div>
    );
}
