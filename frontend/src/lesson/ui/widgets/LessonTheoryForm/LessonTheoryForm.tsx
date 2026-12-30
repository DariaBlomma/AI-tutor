import { useState } from 'react';

import { AuthService } from '@/auth/services/AuthService.ts';
import { useTaskRefs } from '@/task/hooks';
import { BaseImageUpload } from '@/shared/ui-kit/BaseImageUpload/BaseImageUpload.tsx';
import { BaseInputTextarea } from '@/shared/ui-kit/BaseInputTextarea/BaseInputTextarea.tsx';
import { BaseSelectSingle } from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle.tsx';
import { BaseSelectSingleCreatable } from '@/shared/ui-kit/BaseSelectSingleCreatable/BaseSelectSingleCreatable.tsx';
import type { LessonTheoryFormProps } from '@/lesson/types';

import styles from './LessonTheoryForm.module.scss';

// Форма блока теории (создание/редактирование в модалке): грамматический тип (тот же
// справочник, что у заданий, — обязателен; создание на лету — только у админа) +
// картинка (только загрузка) + описание (опционально). Названия у блока нет —
// блок = картинка + описание.
export function LessonTheoryForm({ block, isSubmitting, error, onSubmit, onCancel }: LessonTheoryFormProps) {
    const refs = useTaskRefs();
    const isAdmin = AuthService.hasAdminAccess();
    const [grammarTypeId, setGrammarTypeId] = useState<number>(block?.grammarTypeId ?? 0);
    const [imageUrl, setImageUrl] = useState(block?.imageUrl ?? '');
    const [text, setText] = useState(block?.text ?? '');

    const typeOptions = refs.grammarTypes.map((type) => ({ value: String(type.id), label: type.name }));
    const isSubmitDisabled = isSubmitting
        || refs.isLoading
        || grammarTypeId <= 0
        || imageUrl.trim() === '';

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
            <BaseImageUpload
                value={imageUrl}
                label="Картинка"
                isRequired
                onUploaded={(url) => setImageUrl(url)}
                onRemoved={() => setImageUrl('')}
            />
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
                        imageUrl: imageUrl.trim(),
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
