import { useRef } from 'react';
import { BaseImageUpload } from '@/shared/ui-kit/BaseImageUpload/BaseImageUpload.tsx';
import { BaseRichTextEditor } from '@/shared/ui-kit/BaseRichTextEditor/BaseRichTextEditor.tsx';
import type { TaskSpeakingMonologueFieldsProps } from '@/task/types';
import styles from './TaskSpeakingMonologueFields.module.scss';

// Блок материала устного «Монолога» (speaking_monologue): обязательное rich-описание задания
// (в описании — текст задания из банка ФИПИ) + картинки по слотам format_rules.images
// (у ЕГЭ ровно 2 рядом, у ОГЭ картинки не запрашиваются вовсе). Пунктов у монолога нет:
// ученик записывает монолог вне сайта и сдаёт на проверку учителю.
export function TaskSpeakingMonologueFields({
    description,
    imageUrls,
    imagesCount,
    imagesRequired,
    descriptionError,
    imagesError,
    disabled = false,
    onDescriptionChange,
    onImageUploaded,
    onImageRemoved,
    onUploadingChange,
}: TaskSpeakingMonologueFieldsProps) {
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

    // Ровно по слоту на требуемую картинку (ЕГЭ — 2). Если требуемого количества нет,
    // но картинки нужны — показываем один слот.
    const slots = imagesCount > 0 ? imagesCount : imagesRequired ? 1 : 0;

    return (
        <div className={styles.section}>
            <div className={styles.sectionTitle}>Задание</div>

            <div className={styles.field}>
                <BaseRichTextEditor
                    label="Описание задания"
                    isRequired
                    value={description}
                    error={descriptionError}
                    placeholder="Текст задания целиком (материал монолога)"
                    onChange={onDescriptionChange}
                />
            </div>

            {slots > 0 && (
                <div className={`${styles.field} ${styles.images}`}>
                    {Array.from({ length: slots }, (_, slot) => (
                        <div key={slot} className={styles.imageSlot}>
                            <BaseImageUpload
                                label={`Картинка ${slot + 1}`}
                                isRequired={imagesRequired}
                                value={imageUrls[slot] ?? ''}
                                error={imagesError}
                                disabled={disabled}
                                onUploaded={(url) => onImageUploaded(slot, url)}
                                onRemoved={() => onImageRemoved(slot)}
                                onUploadingChange={(uploading) => handleSlotUploadingChange(slot, uploading)}
                            />
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
