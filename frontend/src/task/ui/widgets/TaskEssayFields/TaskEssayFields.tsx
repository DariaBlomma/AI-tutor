import { useRef } from 'react';
import { BaseImageUpload } from '@/shared/ui-kit/BaseImageUpload/BaseImageUpload.tsx';
import { BaseRichTextEditor } from '@/shared/ui-kit/BaseRichTextEditor/BaseRichTextEditor.tsx';
import type { TaskEssayFieldsProps } from '@/task/types';
import styles from './TaskEssayFields.module.scss';

// Блок материала эссе (layout=essay, временный формат): два варианта задания — таблица и
// график, каждый — rich-описание (HTML из BaseRichTextEditor — абзацы сохраняются) + картинка
// (/image/files/{publicId}). Пунктов нет: ученик пишет эссе вне сайта и сдаёт на проверку
// учителю. Варианты показываются оба (переключателя и выбора нет — решение пользователя).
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
                <BaseRichTextEditor
                    label="Описание варианта «Таблица»"
                    isRequired
                    value={tableDescription}
                    error={descriptionsError}
                    placeholder="Текст задания для варианта с таблицей"
                    disabled={disabled}
                    readOnly={disabled}
                    onChange={onTableDescriptionChange}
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
                <BaseRichTextEditor
                    label="Описание варианта «График»"
                    isRequired
                    value={chartDescription}
                    error={descriptionsError}
                    placeholder="Текст задания для варианта с графиком"
                    disabled={disabled}
                    readOnly={disabled}
                    onChange={onChartDescriptionChange}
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
