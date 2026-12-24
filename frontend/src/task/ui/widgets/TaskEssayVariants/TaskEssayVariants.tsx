import { TaskDescriptionView } from '@/task/ui/widgets/TaskDescriptionView/TaskDescriptionView.tsx';
import { TaskImagesRow } from '@/task/ui/widgets/TaskImagesRow/TaskImagesRow.tsx';
import type { TaskEssayVariantsProps } from '@/task/types';
import styles from './TaskEssayVariants.module.scss';

// Материал эссе (tasks.context, type=ESSAY) для просмотра: два варианта задания — таблица
// и график (описание + картинка каждый). Варианты показываются оба, без переключателя
// (решение пользователя). Единый блок для всех экранов: ученик, проверка, просмотр, отчёт.
export function TaskEssayVariants({ tableDescription, chartDescription, imageUrls, className }: TaskEssayVariantsProps) {
    if (!tableDescription && !chartDescription) return null;

    return (
        <div className={className}>
            {tableDescription && (
                <div className={styles.variant}>
                    <div className={styles.variantLabel}>Таблица</div>
                    <TaskDescriptionView description={tableDescription} />
                    <TaskImagesRow imageUrls={imageUrls?.slice(0, 1)} className={styles.images} />
                </div>
            )}
            {chartDescription && (
                <div className={styles.variant}>
                    <div className={styles.variantLabel}>График</div>
                    <TaskDescriptionView description={chartDescription} />
                    <TaskImagesRow imageUrls={imageUrls?.slice(1, 2)} className={styles.images} />
                </div>
            )}
        </div>
    );
}
