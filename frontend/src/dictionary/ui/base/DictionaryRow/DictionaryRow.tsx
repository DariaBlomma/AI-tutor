import { BaseIconButton } from '@/shared/ui-kit/BaseIconButton/BaseIconButton.tsx';
import { IconChart, IconEye, IconHeadphones, IconPencil, IconStudents, IconTrash } from '@/shared/icons';
import { VocabularyMode } from '@/dictionary/types';
import { DictionaryActions } from '@/dictionary/ui/base/DictionaryActions/DictionaryActions.tsx';
import { DictionaryTitle } from '@/dictionary/ui/base/DictionaryTitle/DictionaryTitle.tsx';
import type { DictionaryRowProps } from '@/dictionary/types';
import { formatDictionaryStudents, getDictionaryChips } from '@/dictionary/utils';

import styles from './DictionaryRow.module.scss';

// Строка списка учителя: название с чипами, число слов, назначенные ученики списком через
// запятую и действия. Просмотр (глаз) ведёт на страницу словаря, редактирование (карандаш)
// доступно автору и админу, статистика (график) — на историю словаря, наушники — на проверку
// «Произношения» (рисуются только у словарей вида «Произношение», выключены без попыток на
// проверке). Корзина рисуется только когда canDelete (индивидуальные — у всех учителей, общие
// — у админа): удаление физическое.
export function DictionaryRow({
    item,
    canEdit,
    canDelete,
    canReview,
    onOpen,
    onEdit,
    onStatistics,
    onReview,
    onDelete,
    deleteBtnRef,
    reviewBtnRef,
}: DictionaryRowProps) {
    const isUnassigned = item.students.length === 0;

    return (
        <tr>
            <td>
                <DictionaryTitle title={item.title} chips={getDictionaryChips(item)} />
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
                <DictionaryActions>
                    {item.mode === VocabularyMode.PRONUNCIATION && (
                        // Обёртка — якорь попапа-подсказки «сначала выберите ученика»: BaseIconButton не принимает ref.
                        <span ref={reviewBtnRef}>
                            <BaseIconButton
                                label={`Проверить словарь «${item.title}»`}
                                disabled={!canReview}
                                onClick={onReview}
                            >
                                <IconHeadphones width={14} height={14} />
                            </BaseIconButton>
                        </span>
                    )}
                    <BaseIconButton label={`Открыть словарь «${item.title}»`} onClick={onOpen}>
                        <IconEye width={14} height={14} />
                    </BaseIconButton>
                    <BaseIconButton
                        label={`Редактировать словарь «${item.title}»`}
                        disabled={!canEdit}
                        onClick={onEdit}
                    >
                        <IconPencil width={14} height={14} />
                    </BaseIconButton>
                    <BaseIconButton label={`Статистика словаря «${item.title}»`} onClick={onStatistics}>
                        <IconChart width={14} height={14} />
                    </BaseIconButton>
                    {canDelete && (
                        // Обёртка — якорь попапа подтверждения: BaseIconButton не принимает ref.
                        <span ref={deleteBtnRef}>
                            <BaseIconButton
                                label={`Удалить словарь «${item.title}»`}
                                isDanger
                                onClick={onDelete}
                            >
                                <IconTrash width={14} height={14} />
                            </BaseIconButton>
                        </span>
                    )}
                </DictionaryActions>
            </td>
        </tr>
    );
}
