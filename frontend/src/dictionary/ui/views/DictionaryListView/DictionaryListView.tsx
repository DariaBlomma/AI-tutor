import { useCallback, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { BaseButton } from '@/shared/ui-kit/BaseButton/BaseButton.tsx';
import { SectionTabs } from '@/shared/widgets/SectionTabs/SectionTabs.tsx';
import { ConfirmDeletePopup } from '@/shared/widgets/ConfirmDeletePopup/ConfirmDeletePopup.tsx';
import { DICTIONARY_CREATE_ROUTE } from '@/dictionary/data';
import { useDictionaryDeletion, useDictionaryListFilters } from '@/dictionary/hooks';
import { DictionaryFilters } from '@/dictionary/ui/widgets/DictionaryFilters/DictionaryFilters.tsx';
import { DictionaryTable } from '@/dictionary/ui/widgets/DictionaryTable/DictionaryTable.tsx';
import type { DictionaryListViewProps } from '@/dictionary/types';

import styles from './DictionaryListView.module.scss';

// Страница «Мои словари» учителя (таб «Словари» раздела «Курсы»): табы, одна горизонталь
// с кнопкой создания, фильтрами и массовыми удалениями, таблица. Фильтры живут в URL —
// их связывает хук страницы, виджеты получают их пропсами. Массовое удаление (физическое,
// с прогрессом и статистикой): «Удалить словари ученика» — при выбранном ученике, «Удалить
// словари курса» — только у админа при выбранном курсе; подтверждение — попап у кнопки.
export function DictionaryListView({ tabs }: DictionaryListViewProps) {
    const navigate = useNavigate();
    const { filters, updateFilters } = useDictionaryListFilters();
    const { busy, error: deleteError, clearError, deleteByStudent, deleteByCourse } = useDictionaryDeletion();

    // Подтверждение массового удаления — попап у кнопки в тулбаре (якорь — ref кнопки).
    const [bulkConfirm, setBulkConfirm] = useState<'student' | 'course' | null>(null);
    const studentBtnRef = useRef<HTMLButtonElement>(null);
    const courseBtnRef = useRef<HTMLButtonElement>(null);

    const closeBulkPopup = useCallback(() => {
        setBulkConfirm(null);
        clearError();
    }, [clearError]);

    const confirmBulkDelete = useCallback(async () => {
        if (bulkConfirm === 'student' && filters.studentId != null) {
            await deleteByStudent(filters.studentId);
        } else if (bulkConfirm === 'course' && filters.courseId != null) {
            await deleteByCourse(filters.courseId);
        }
        setBulkConfirm(null);
    }, [bulkConfirm, filters.courseId, filters.studentId, deleteByStudent, deleteByCourse]);

    const isAdmin = AuthService.hasAdminAccess();

    return (
        <div className={styles.page}>
            {tabs && <SectionTabs items={tabs} />}
            <div className={styles.toolbar}>
                {/* Без «+» и без невидимой рамки BaseButton — в размер «Создать курс» на каталоге курсов. */}
                <BaseButton className={styles.createBtn} onClick={() => void navigate({ to: DICTIONARY_CREATE_ROUTE })}>
                    Создать словарь
                </BaseButton>
                <DictionaryFilters filters={filters} onChange={updateFilters} />
                <div className={styles.bulk}>
                    {filters.studentId != null && (
                        <button
                            type="button"
                            ref={studentBtnRef}
                            className={styles.bulkDelete}
                            onClick={() => setBulkConfirm('student')}
                        >
                            Удалить словари ученика
                        </button>
                    )}
                    {isAdmin && filters.courseId != null && (
                        <button
                            type="button"
                            ref={courseBtnRef}
                            className={styles.bulkDelete}
                            onClick={() => setBulkConfirm('course')}
                        >
                            Удалить словари курса
                        </button>
                    )}
                </div>
            </div>
            {deleteError && <p className={styles.error}>{deleteError}</p>}
            <DictionaryTable filters={filters} />
            {bulkConfirm === 'student' && filters.studentId != null && (
                <ConfirmDeletePopup
                    text="Удалить все словари выбранного ученика? Прогресс и статистика по ним будут удалены."
                    busy={busy}
                    getAnchorRect={() => studentBtnRef.current?.getBoundingClientRect() ?? null}
                    open
                    onOpenChange={closeBulkPopup}
                    onConfirm={() => void confirmBulkDelete()}
                />
            )}
            {bulkConfirm === 'course' && filters.courseId != null && (
                <ConfirmDeletePopup
                    text="Удалить все словари курса? Прогресс и статистика учеников по ним будут удалены."
                    busy={busy}
                    getAnchorRect={() => courseBtnRef.current?.getBoundingClientRect() ?? null}
                    open
                    onOpenChange={closeBulkPopup}
                    onConfirm={() => void confirmBulkDelete()}
                />
            )}
        </div>
    );
}
