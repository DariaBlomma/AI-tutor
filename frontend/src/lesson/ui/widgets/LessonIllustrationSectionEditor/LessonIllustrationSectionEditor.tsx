import { BaseImageUpload } from '@/shared/ui-kit/BaseImageUpload/BaseImageUpload.tsx';
import { BaseInputText } from '@/shared/ui-kit/BaseInputText/BaseInputText.tsx';
import type { LessonIllustrationSectionEditorProps } from '@/lesson/types';

import styles from './LessonIllustrationSectionEditor.module.scss';

// Редактор секции-иллюстрации: загрузка картинки на сервер (BaseImageUpload) + подпись.
// Без предзаполненных вариантов — картинка только загружается.
export function LessonIllustrationSectionEditor({ section, onChange }: LessonIllustrationSectionEditorProps) {
    return (
        <div className={styles.list}>
            <BaseImageUpload
                value={section.imageUrl}
                label="Картинка"
                isRequired
                onUploaded={(url) => onChange({ ...section, imageUrl: url })}
                onRemoved={() => onChange({ ...section, imageUrl: '' })}
            />
            <BaseInputText
                label="Подпись (необязательно)"
                value={section.caption ?? ''}
                onChange={(e) => onChange({ ...section, caption: e.target.value })}
                placeholder="A New Year table with olivier salad"
            />
        </div>
    );
}
