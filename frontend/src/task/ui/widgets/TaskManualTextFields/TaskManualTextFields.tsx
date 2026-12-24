import { BaseInputTextarea } from '@/shared/ui-kit/BaseInputTextarea/BaseInputTextarea.tsx';
import type { TaskManualTextFieldsProps } from '@/task/types';
import styles from './TaskManualTextFields.module.scss';

// Блок текста задания для механик manual_text (чтение вслух, личное письмо): обычная textarea
// (не rich — по решению пользователя), содержимое без преобразований уходит в
// tasks.context.description. Пунктов у задания нет: ученик выполняет его вне сайта
// и сдаёт на проверку учителю.
export function TaskManualTextFields({
    value,
    error,
    disabled = false,
    label = 'Текст задания',
    placeholder,
    onChange,
}: TaskManualTextFieldsProps) {
    return (
        <div className={styles.section}>
            <div className={styles.sectionTitle}>Задание</div>
            <div className={styles.field}>
                <BaseInputTextarea
                    label={label}
                    isRequired
                    value={value}
                    error={error}
                    placeholder={placeholder ?? 'Текст задания целиком'}
                    disabled={disabled}
                    readOnly={disabled}
                    onChange={(e) => onChange(e.target.value)}
                />
            </div>
        </div>
    );
}
