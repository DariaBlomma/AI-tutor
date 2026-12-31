import { BaseIconButton } from '@/shared/ui-kit/BaseIconButton/BaseIconButton.tsx';
import { IconChart, IconFlame, IconPlay } from '@/shared/icons';
import { DictionaryActions } from '@/dictionary/ui/base/DictionaryActions/DictionaryActions.tsx';
import { DictionaryTitle } from '@/dictionary/ui/base/DictionaryTitle/DictionaryTitle.tsx';
import type { DictionaryStudentRowProps } from '@/dictionary/types';
import { getDictionaryChips } from '@/dictionary/utils';

import styles from './DictionaryStudentRow.module.scss';

// Строка списка ученика: название с чипами, число слов, streak (дни подряд с тренировкой) и действия.
// «Пройти» и «Статистика» выключены до своих этапов фичи (тренировка, история и статистика).
export function DictionaryStudentRow({ item }: DictionaryStudentRowProps) {
    return (
        <tr>
            <td>
                <DictionaryTitle title={item.title} chips={getDictionaryChips(item)} />
            </td>
            <td>{item.wordCount}</td>
            <td>
                <span className={styles.streak} title="Дни подряд с тренировкой">
                    <IconFlame width={16} height={16} className={styles.streakIcon} />
                    {item.streak}
                </span>
            </td>
            <td>
                <DictionaryActions>
                    <BaseIconButton label={`Пройти словарь «${item.title}»`} disabled>
                        <IconPlay width={14} height={14} />
                    </BaseIconButton>
                    <BaseIconButton label={`Статистика словаря «${item.title}»`} disabled>
                        <IconChart width={14} height={14} />
                    </BaseIconButton>
                </DictionaryActions>
            </td>
        </tr>
    );
}
