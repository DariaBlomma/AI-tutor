import { useRef } from 'react';
import { BaseImageUpload } from '@/shared/ui-kit/BaseImageUpload/BaseImageUpload.tsx';
import { BaseInputTextarea } from '@/shared/ui-kit/BaseInputTextarea/BaseInputTextarea.tsx';
import type { TaskEssayFieldsProps } from '@/task/types';
import styles from './TaskEssayFields.module.scss';

// Блок материала эссе (layout=essay, временный формат): два варианта задания — таблица и
// график, каждый — обычная textarea с описанием + картинка (/image/files/{publicId}).
// Пунктов нет: ученик пишет эссе вне сайта и сдаёт на проверку учителю. Варианты показываются
// оба (переключателя и выбора нет — решение пользователя).
export function TaskEssayFields({
    tableDescription,
    chartDescription,
    imageUrls,
    descriptionsError,
    imagesError,
    disabled = false,
    onTableDescriptionChange,
    onChartDescriptionChange,
    onImageUploaded,
    onImageRemoved,
    onUploadingChange,
}: TaskEssayFieldsProps) {
    // Слоты, где картинка прямо сейчас грузится на сервер: рендер от этого не зависит,
    // поэтому ref, а не state — на время загрузки блокируем сохранение формы.
    const uploadingSlotsRef = useRef<Set<number>>(new Set());

    const handleSlotUploadingChange = (slot: number, uploading: boolean) => {
        if (uploading) {
            uploadingSlotsRef.current.add(slot);
        } else {
            uploadingSlotsRef.current.delete(slot);
        }
        onUploadingChange(uploadingSlotsRef.current.size > 0);
    };

    return (
        <div className={styles.section}>
            <div className={styles.sectionTitle}>Задание</div>

            <div className={styles.field}>
                <BaseInputTextarea
                    label="Описание варианта «Таблица»"
                    isRequired
                    value={tableDescription}
                    error={descriptionsError}
                    placeholder="Текст задания для варианта с таблицей"
                    disabled={disabled}
                    readOnly={disabled}
                    onChange={(e) => onTableDescriptionChange(e.target.value)}
                />
                <div className={styles.imageSlot}>
                    <BaseImageUpload
                        label="Картинка — таблица"
                        isRequired
                        value={imageUrls[0] ?? ''}
                        error={imagesError}
                        disabled={disabled}
                        onUploaded={(url) => onImageUploaded(0, url)}
                        onRemoved={() => onImageRemoved(0)}
                        onUploadingChange={(uploading) => handleSlotUploadingChange(0, uploading)}
                    />
                </div>
            </div>

            <div className={styles.field}>
                <BaseInputTextarea
                    label="Описание варианта «График»"
                    isRequired
                    value={chartDescription}
                    error={descriptionsError}
                    placeholder="Текст задания для варианта с графиком"
                    disabled={disabled}
                    readOnly={disabled}
                    onChange={(e) => onChartDescriptionChange(e.target.value)}
                />
                <div className={styles.imageSlot}>
                    <BaseImageUpload
                        label="Картинка — график"
                        isRequired
                        value={imageUrls[1] ?? ''}
                        error={imagesError}
                        disabled={disabled}
                        onUploaded={(url) => onImageUploaded(1, url)}
                        onRemoved={() => onImageRemoved(1)}
                        onUploadingChange={(uploading) => handleSlotUploadingChange(1, uploading)}
                    />
                </div>
            </div>
        </div>
    );
}
