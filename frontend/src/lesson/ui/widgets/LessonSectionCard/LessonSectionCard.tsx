import { BaseIconButton } from '@/shared/ui-kit/BaseIconButton/BaseIconButton.tsx';
import { IconTrash } from '@/shared/icons';
import { BaseSelectSingle } from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle.tsx';
import { SECTION_TYPE_OPTIONS } from '@/lesson/data';
import type { LessonSectionType } from '@/lesson/types';
import type { LessonSectionCardProps } from '@/lesson/types';

import styles from './LessonSectionCard.module.scss';

// Карточка секции в конструкторе урока: селект типа (тип можно поменять в процессе
// редактирования — контент пересоздаётся заготовкой), необязательный заголовок,
// кнопки порядка и удаления (проектные BaseIconButton, как в списке курсов);
// внутри — редактор конкретного типа.
export function LessonSectionCard({
    type,
    index,
    total,
    title,
    onTypeChange,
    onTitleChange,
    onUp,
    onDown,
    onRemove,
    children,
}: LessonSectionCardProps) {
    return (
        <section className={styles.card}>
            <div className={styles.head}>
                <div className={styles.typeSelect}>
                    <BaseSelectSingle
                        options={SECTION_TYPE_OPTIONS}
                        value={type}
                        onChange={(value) => onTypeChange(value as LessonSectionType)}
                        isClearable={false}
                        ariaLabel="Тип секции"
                    />
                </div>
                <div className={styles.actions}>
                    <BaseIconButton label="Переместить выше" disabled={index === 0} onClick={onUp}>
                        ↑
                    </BaseIconButton>
                    <BaseIconButton label="Переместить ниже" disabled={index === total - 1} onClick={onDown}>
                        ↓
                    </BaseIconButton>
                    <BaseIconButton label="Удалить секцию" isDanger onClick={onRemove}>
                        <IconTrash width={16} height={16} />
                    </BaseIconButton>
                </div>
            </div>
            <input
                className={styles.titleInput}
                value={title ?? ''}
                onChange={(e) => onTitleChange(e.target.value)}
                placeholder="Заголовок секции (необязательно)"
            />
            {children}
        </section>
    );
}
