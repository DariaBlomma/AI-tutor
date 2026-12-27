import type { LessonImageProps } from '@/lesson/types';

import styles from './LessonImage.module.scss';

// Переиспользуемая картинка урока: карточка в тонах сайта. Без логики — источник и alt пропсами.
export function LessonImage({ src, alt }: LessonImageProps) {
    return (
        <div className={styles.wrap}>
            <img src={src} alt={alt} className={styles.image} loading="eager" />
        </div>
    );
}
