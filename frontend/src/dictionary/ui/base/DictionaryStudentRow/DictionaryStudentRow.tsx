import { BaseIconButton } from '@/shared/ui-kit/BaseIconButton/BaseIconButton.tsx';
import { IconChart, IconFlame, IconPlay } from '@/shared/icons';
import { DictionaryActions } from '@/dictionary/ui/base/DictionaryActions/DictionaryActions.tsx';
import { DictionaryTitle } from '@/dictionary/ui/base/DictionaryTitle/DictionaryTitle.tsx';
import type { DictionaryStudentRowProps } from '@/dictionary/types';
import { getDictionaryChips, getDictionaryTrainButtonState } from '@/dictionary/utils';

import styles from './DictionaryStudentRow.module.scss';

// Строка списка ученика: название с чипами, число слов, streak (дни подряд с тренировкой) и действия.
// «Пройти» продолжает незаконченную попытку или начинает новую по наступившим словам; без наступивших
// слов кнопка серая с подписью-тултипом. «Статистика» выключена до своего этапа фичи.
export function DictionaryStudentRow({ item, onTrain }: DictionaryStudentRowProps) {
    const train = getDictionaryTrainButtonState(item);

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
                    {train.isDisabled ? (
                        // Тултип по обёртке: у выключенной кнопки браузер его может не показать.
                        <span title={train.label}>
                            <BaseIconButton label={train.label} disabled>
                                <IconPlay width={14} height={14} />
                            </BaseIconButton>
                        </span>
                    ) : (
                        <BaseIconButton label={train.label} onClick={onTrain}>
                            <IconPlay width={14} height={14} />
                        </BaseIconButton>
                    )}
                    <BaseIconButton label={`Статистика словаря «${item.title}»`} disabled>
                        <IconChart width={14} height={14} />
                    </BaseIconButton>
                </DictionaryActions>
            </td>
        </tr>
    );
}
