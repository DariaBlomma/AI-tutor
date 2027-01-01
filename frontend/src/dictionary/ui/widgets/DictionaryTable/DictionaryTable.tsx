import { useCallback, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { ConfirmDeletePopup } from '@/shared/widgets/ConfirmDeletePopup/ConfirmDeletePopup.tsx';
import {
    DICTIONARY_EDIT_ROUTE,
    DICTIONARY_REVIEW_ROUTE,
    DICTIONARY_STATISTICS_ROUTE,
    DICTIONARY_TABLE_COLUMNS,
    DICTIONARY_VIEW_ROUTE,
} from '@/dictionary/data';
import { useDictionariesPage, useDictionaryDeletion } from '@/dictionary/hooks';
import { DictionaryReviewHintPopup } from '@/dictionary/ui/base/DictionaryReviewHintPopup/DictionaryReviewHintPopup.tsx';
import { DictionaryRow } from '@/dictionary/ui/base/DictionaryRow/DictionaryRow.tsx';
import { DictionaryTableLayout } from '@/dictionary/ui/layouts/DictionaryTableLayout/DictionaryTableLayout.tsx';
import { VocabularyScope } from '@/dictionary/types';
import type { DictionaryTableProps, DictionaryTableState, VocabularyListItem } from '@/dictionary/types';
import { getDictionaryEmptyText, getDictionaryReviewButtonState } from '@/dictionary/utils';

import styles from './DictionaryTable.module.scss';

// Таблица списка словарей учителя: сама загружает данные по фильтрам (useDictionariesPage) и рисует
// строки в общем каркасе таблицы. Глаз ведёт на просмотр словаря, карандаш — на форму редактирования
// (автор и админ), график — на историю и статистику, наушники — на проверку «Произношения» выбранного
// ученика (у общего без выбора — попап-подсказка «сначала выберите ученика»), корзина — на физическое
// удаление с подтверждением в попапе у кнопки (индивидуальные — у всех, общие — только у админа).
export function DictionaryTable({ filters }: DictionaryTableProps) {
    const navigate = useNavigate();
    const { dictionaries, isLoading, error } = useDictionariesPage(filters);
    const { busy, error: deleteError, clearError, deleteVocabulary } = useDictionaryDeletion();

    // Подтверждение удаления — компактный попап рядом с корзиной конкретной строки.
    // Якорь — кнопка кликнувшей строки: callback-ref в Map по id словаря.
    const [deleteTarget, setDeleteTarget] = useState<{ id: number; title: string } | null>(null);
    const deleteBtnRefs = useRef(new Map<number, HTMLButtonElement>());

    const setDeleteBtnRef = useCallback(
        (id: number) => (el: HTMLButtonElement | null) => {
            if (el) deleteBtnRefs.current.set(id, el);
            else deleteBtnRefs.current.delete(id);
        },
        [],
    );

    const getDeleteAnchor = useCallback(
        (id: number): DOMRect | null => deleteBtnRefs.current.get(id)?.getBoundingClientRect() ?? null,
        [],
    );

    const closeDeletePopup = useCallback(() => {
        setDeleteTarget(null);
        clearError();
    }, [clearError]);

    const confirmDelete = useCallback(async () => {
        if (!deleteTarget) return;
        await deleteVocabulary(deleteTarget.id);
        setDeleteTarget(null);
    }, [deleteTarget, deleteVocabulary]);

    // Проверка «Произношения»: попап-подсказка рядом с наушниками конкретной строки.
    const [reviewTarget, setReviewTarget] = useState<{ id: number; title: string } | null>(null);
    const reviewBtnRefs = useRef(new Map<number, HTMLButtonElement>());

    const setReviewBtnRef = useCallback(
        (id: number) => (el: HTMLButtonElement | null) => {
            if (el) reviewBtnRefs.current.set(id, el);
            else reviewBtnRefs.current.delete(id);
        },
        [],
    );

    const getReviewAnchor = useCallback(
        (id: number): DOMRect | null => reviewBtnRefs.current.get(id)?.getBoundingClientRect() ?? null,
        [],
    );

    const handleReview = useCallback((item: VocabularyListItem) => {
        const state = getDictionaryReviewButtonState(item, filters.studentId);
        if (state.isDisabled) {
            return;
        }
        if (state.needsStudent) {
            setReviewTarget({ id: item.id, title: item.title });
            return;
        }
        const studentId = filters.studentId ?? item.students[0]?.id;
        if (studentId == null) {
            return;
        }
        void navigate({
            to: DICTIONARY_REVIEW_ROUTE,
            params: { dictionaryId: String(item.id) },
            search: { studentId },
        });
    }, [filters.studentId, navigate]);

    const state: DictionaryTableState = {
        isLoading,
        error,
        isEmpty: !isLoading && !error && dictionaries.length === 0,
        emptyText: getDictionaryEmptyText(filters),
    };

    const isAdmin = AuthService.hasAdminAccess();

    return (
        <div className={styles.wrapper}>
            <DictionaryTableLayout columns={DICTIONARY_TABLE_COLUMNS} state={state}>
                {dictionaries.map((item) => (
                    <DictionaryRow
                        key={item.id}
                        item={item}
                        canEdit={AuthService.canManageResource(item.createdById)}
                        canDelete={isAdmin || item.scope === VocabularyScope.INDIVIDUAL}
                        canReview={!getDictionaryReviewButtonState(item, filters.studentId).isDisabled}
                        onOpen={() => void navigate({
                            to: DICTIONARY_VIEW_ROUTE,
                            params: { dictionaryId: String(item.id) },
                        })}
                        onEdit={() => void navigate({
                            to: DICTIONARY_EDIT_ROUTE,
                            params: { dictionaryId: String(item.id) },
                        })}
                        onStatistics={() => void navigate({
                            to: DICTIONARY_STATISTICS_ROUTE,
                            params: { dictionaryId: String(item.id) },
                            search: { studentId: undefined },
                        })}
                        onReview={() => handleReview(item)}
                        onDelete={() => setDeleteTarget({ id: item.id, title: item.title })}
                        deleteBtnRef={setDeleteBtnRef(item.id)}
                        reviewBtnRef={setReviewBtnRef(item.id)}
                    />
                ))}
            </DictionaryTableLayout>
            {deleteError && <p className={styles.error}>{deleteError}</p>}
            {deleteTarget && (
                <ConfirmDeletePopup
                    text={`Удалить словарь «${deleteTarget.title}»? Прогресс и статистика по нему будут удалены.`}
                    busy={busy}
                    getAnchorRect={() => getDeleteAnchor(deleteTarget.id)}
                    open
                    onOpenChange={closeDeletePopup}
                    onConfirm={() => void confirmDelete()}
                />
            )}
            {reviewTarget && (
                <DictionaryReviewHintPopup
                    text={`Проверять словарь «${reviewTarget.title}» можно по одному ученику — сначала выберите его фильтром «Ученик».`}
                    getAnchorRect={() => getReviewAnchor(reviewTarget.id)}
                    open
                    onOpenChange={() => setReviewTarget(null)}
                />
            )}
        </div>
    );
}
