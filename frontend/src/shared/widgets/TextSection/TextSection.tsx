import type { TextSectionProps } from '@/shared/types/text-section';
import styles from './TextSection.module.scss';

// Блок «Текст» — материал задания для TFNS/MATCHING (tasks.context, type=TEXT).
// Заголовок текста не показывается: достаточно названия самого задания (сохранённые заголовки
// переносятся в пейлоад на уровне TaskForm, не теряясь при пересохранении).
// Аудио-материал бэк формально допускает, но он не реализован — только текст.
export function TextSection({ text, onTextChange, required, error, disabled = false }: TextSectionProps) {
    return (
        <div className={styles.section}>
            <div className={styles.sectionTitle}>
                <span>Текст</span>
                {required && <span className={styles.req}>*</span>}
            </div>

            <div className={styles.field}>
                <label className={styles.fieldLabel}>
                    Текст {required && <span className={styles.req}>*</span>}
                </label>
                <textarea
                    className={`${styles.textarea} ${error ? styles.textareaError : ''}`}
                    value={text}
                    placeholder="Вставьте текст, по которому будут составляться утверждения..."
                    disabled={disabled}
                    readOnly={disabled}
                    onChange={(e) => onTextChange(e.target.value)}
                />
                {error && <div className={styles.fieldError}>{error}</div>}
            </div>
        </div>
    );
}
