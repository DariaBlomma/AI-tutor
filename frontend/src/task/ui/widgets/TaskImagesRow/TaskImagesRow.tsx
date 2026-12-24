import { toImageUrl } from '@/shared/utils';
import type { TaskImagesRowProps } from '@/task/types';
import styles from './TaskImagesRow.module.scss';

// Картинки задания (tasks.context.imageUrls, файлы на сервере /image/files/{publicId}) для
// просмотра: ряд по горизонтали (у монолога ЕГЭ ровно 2 рядом), компактный размер — примерно
// четверть ширины контейнера на картинку. Единый блок для всех экранов: ученик, проверка,
// просмотр задания, отчёт. Пустой массив не рендерится.
export function TaskImagesRow({ imageUrls, className }: TaskImagesRowProps) {
    if (!imageUrls?.length) return null;

    return (
        <div className={`${styles.row} ${className ?? ''}`}>
            {imageUrls.map((url) => (
                <img
                    key={url}
                    src={toImageUrl(url)}
                    alt="Картинка задания"
                    className={styles.image}
                />
            ))}
        </div>
    );
}
