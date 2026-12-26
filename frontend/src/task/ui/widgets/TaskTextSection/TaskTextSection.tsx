import { BaseRichTextEditor } from '@/shared/ui-kit/BaseRichTextEditor/BaseRichTextEditor.tsx';
import type { TaskTextSectionProps } from '@/task/types';
import styles from './TaskTextSection.module.scss';

// Блок «Текст» — материал задания для TFNS/MATCHING (tasks.context, type=TEXT): rich-текст
// (HTML из BaseRichTextEditor — абзацы сохраняются). Заголовок текста не показывается:
// достаточно названия самого задания (сохранённые заголовки переносятся в пейлоад на уровне
// TaskForm, не теряясь при пересохранении). Аудио-материал бэк формально допускает,
// но он не реализован — только текст.
export function TaskTextSection({ text, onTextChange, error, disabled = false }: TaskTextSectionProps) {
    return (
        <div className={styles.section}>
            <div className={styles.sectionTitle}>Текст</div>

            <div className={styles.field}>
                <BaseRichTextEditor
                    label="Текст"
                    isRequired
                    value={text}
                    error={error}
                    placeholder="Вставьте текст, по которому будут составляться утверждения..."
                    disabled={disabled}
                    readOnly={disabled}
                    onChange={onTextChange}
                />
            </div>
        </div>
    );
}
