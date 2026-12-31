import { useState } from 'react';

import { AuthService } from '@/auth/services/AuthService.ts';
import { useTaskRefs } from '@/task/hooks';
import { BaseImageUpload } from '@/shared/ui-kit/BaseImageUpload/BaseImageUpload.tsx';
import { BaseInputTextarea } from '@/shared/ui-kit/BaseInputTextarea/BaseInputTextarea.tsx';
import { BaseSelectSingle } from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle.tsx';
import { BaseSelectSingleCreatable } from '@/shared/ui-kit/BaseSelectSingleCreatable/BaseSelectSingleCreatable.tsx';
import { LessonEditorAddButton } from '@/lesson/ui/base/LessonEditorAddButton/LessonEditorAddButton.tsx';
import type { LessonTheoryFormProps } from '@/lesson/types';

import styles from './LessonTheoryForm.module.scss';

// Форма блока теории (создание/редактирование в модалке): грамматический тип (обязателен;
// создание на лету — только у админа) + НЕСКОЛЬКО картинок (строки с загрузкой, добавить
// можно сколько нужно) + описание (опционально). Названия у блока нет.
export function LessonTheoryForm({ block, isSubmitting, error, onSubmit, onCancel }: LessonTheoryFormProps) {
    const refs = useTaskRefs();
    const isAdmin = AuthService.hasAdminAccess();
    const [grammarTypeId, setGrammarTypeId] = useState<number>(block?.grammarTypeId ?? 0);
    // Слоты картинок: загруженный URL или пустая строка (слот без файла).
    const [images, setImages] = useState<string[]>(block?.images.length ? [...block.images] : ['']);
    const [text, setText] = useState(block?.text ?? '');

    const typeOptions = refs.grammarTypes.map((type) => ({ value: String(type.id), label: type.name }));
    const uploadedImages = images.filter((url) => url.trim() !== '');
    const isSubmitDisabled = isSubmitting
        || refs.isLoading
        || grammarTypeId <= 0
        || uploadedImages.length === 0;

    const updateImage = (index: number, url: string) => {
        setImages((prev) => prev.map((item, i) => (i === index ? url : item)));
    };
    const removeImage = (index: number) => {
        setImages((prev) => (prev.length === 1 ? [''] : prev.filter((_, i) => i !== index)));
    };
    const addImageSlot = () => setImages((prev) => [...prev, '']);

    return (
        <div className={styles.form}>
            {isAdmin ? (
                <BaseSelectSingleCreatable
                    label="Грамматический тип"
                    isRequired
                    options={typeOptions}
                    value={grammarTypeId > 0 ? String(grammarTypeId) : ''}
                    onChange={(value) => setGrammarTypeId(Number(value))}
                    onCreate={(name) => refs.createGrammarType(name).then((created) => (created ? String(created.id) : null))}
                    placeholder="Выберите тип"
                    createLabel="грамматический тип"
                />
            ) : (
                <BaseSelectSingle
                    label="Грамматический тип"
                    isRequired
                    options={typeOptions}
                    value={grammarTypeId > 0 ? String(grammarTypeId) : ''}
                    onChange={(value) => setGrammarTypeId(Number(value))}
                    placeholder="Выберите тип"
                    isClearable={false}
                />
            )}
            {images.map((url, index) => (
                <BaseImageUpload
                    key={index}
                    value={url}
                    label={`Картинка ${index + 1}`}
                    // SVG для теории — только админ (учителю поле просто не предлагает .svg).
                    allowSvg={isAdmin}
                    onUploaded={(next) => updateImage(index, next)}
                    onRemoved={() => removeImage(index)}
                />
            ))}
            <LessonEditorAddButton onClick={addImageSlot}>
                + Добавить картинку
            </LessonEditorAddButton>
            <BaseInputTextarea
                label="Описание (необязательно)"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Possessive forms of nouns…"
                rows={6}
            />
            {error && <div className={styles.error}>{error}</div>}
            <div className={styles.actions}>
                <button type="button" className={styles.cancel} onClick={onCancel}>
                    Отмена
                </button>
                <button
                    type="button"
                    className={styles.submit}
                    disabled={isSubmitDisabled}
                    onClick={() => onSubmit({
                        images: uploadedImages,
                        text: text.trim() === '' ? null : text.trim(),
                        grammarTypeId,
                    })}
                >
                    {isSubmitting ? 'Сохраняем…' : 'Сохранить'}
                </button>
            </div>
        </div>
    );
}
