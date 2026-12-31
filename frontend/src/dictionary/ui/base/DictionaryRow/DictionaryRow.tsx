import { BaseIconButton } from '@/shared/ui-kit/BaseIconButton/BaseIconButton.tsx';
import { IconEye, IconPencil, IconStudents, IconTrash } from '@/shared/icons';
import { studentDisplayName } from '@/shared/utils';
import { DictionaryStudentColumn } from '@/dictionary/types';
import type { DictionaryRowProps } from '@/dictionary/types';
import { formatStudentCount, getDictionaryChips } from '@/dictionary/utils';

import styles from './DictionaryRow.module.scss';

// Строка списка словарей: название с чипами, число слов, колонка про учеников и действия.
// Действия выключены: создание, просмотр, правка, назначение и удаление — следующие шаги фичи.
export function DictionaryRow({ item, studentColumn }: DictionaryRowProps) {
    const chips = getDictionaryChips(item);
    const isUnassigned = item.studentCount === 0;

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
            {studentColumn === DictionaryStudentColumn.ASSIGNED && (
                <td>
                    <span className={`${styles.assigned} ${isUnassigned ? styles.unassigned : ''}`}>
                        {!isUnassigned && (
                            <IconStudents width={16} height={16} className={styles.assignedIcon} />
                        )}
                        {formatStudentCount(item.studentCount)}
                    </span>
                </td>
            )}
            {studentColumn === DictionaryStudentColumn.STUDENT && (
                <td>{item.student ? studentDisplayName(item.student) : '—'}</td>
            )}
            <td>
                <div className={styles.actions}>
                    <BaseIconButton label={`Открыть словарь «${item.title}»`} disabled>
                        <IconEye width={14} height={14} />
                    </BaseIconButton>
                    <BaseIconButton label={`Редактировать словарь «${item.title}»`} disabled>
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
