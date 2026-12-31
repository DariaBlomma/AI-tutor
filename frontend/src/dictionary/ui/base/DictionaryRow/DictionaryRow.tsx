import { BaseIconButton } from '@/shared/ui-kit/BaseIconButton/BaseIconButton.tsx';
import { IconEye, IconPencil, IconStudents, IconTrash } from '@/shared/icons';
import type { DictionaryRowProps } from '@/dictionary/types';
import { formatDictionaryStudents, getDictionaryChips } from '@/dictionary/utils';

import styles from './DictionaryRow.module.scss';

// Строка списка словарей: название с чипами, число слов, назначенные ученики списком через
// запятую и действия. Редактирование (карандаш) работает у автора и админа; просмотр,
// назначение и удаление выключены до своих шагов фичи.
export function DictionaryRow({ item, canEdit, onEdit }: DictionaryRowProps) {
    const chips = getDictionaryChips(item);
    const isUnassigned = item.students.length === 0;

    return (
        <tr>
            <td>
                <div className={styles.title}>{item.title}</div>
                {chips.length > 0 && (
                    <div className={styles.chips}>
                        {chips.map((chip) => (
                            <span key={chip} className={styles.chip}>{chip}</span>
                        ))}
                    </div>
                )}
            </td>
            <td>{item.wordCount}</td>
            <td>
                <span className={`${styles.assigned} ${isUnassigned ? styles.unassigned : ''}`}>
                    {!isUnassigned && (
                        <IconStudents width={16} height={16} className={styles.assignedIcon} />
                    )}
                    {formatDictionaryStudents(item.students)}
                </span>
            </td>
            <td>
                <div className={styles.actions}>
                    <BaseIconButton label={`Открыть словарь «${item.title}»`} disabled>
                        <IconEye width={14} height={14} />
                    </BaseIconButton>
                    <BaseIconButton
                        label={`Редактировать словарь «${item.title}»`}
                        disabled={!canEdit}
                        onClick={onEdit}
                    >
                        <IconPencil width={14} height={14} />
                    </BaseIconButton>
                    <BaseIconButton label="Назначить учеников" disabled>
                        <IconStudents width={14} height={14} />
                    </BaseIconButton>
                    <BaseIconButton label={`Удалить словарь «${item.title}»`} isDanger disabled>
                        <IconTrash width={14} height={14} />
                    </BaseIconButton>
                </div>
            </td>
        </tr>
    );
}
