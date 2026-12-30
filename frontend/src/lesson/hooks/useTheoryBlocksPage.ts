import { useCallback, useState } from 'react';

import type { TheoryBlockDto } from '@/lesson/types';
import { useTheoryBlocks } from '@/lesson/hooks';

export interface UseTheoryBlocksPageResult {
    blocks: TheoryBlockDto[];
    isLoading: boolean;
    /** Ошибка списка или последней мутации (для слота notice). */
    error: string | null;
    /** Блок в открытой форме (null + isFormOpen — режим создания). */
    formBlock: TheoryBlockDto | null;
    isFormOpen: boolean;
    /** Блок в подтверждении удаления. */
    deletingBlock: TheoryBlockDto | null;
    isSaving: boolean;
    isDeleting: boolean;
    openCreateForm: () => void;
    openEditForm: (block: TheoryBlockDto) => void;
    closeForm: () => void;
    requestDelete: (block: TheoryBlockDto) => void;
    cancelDelete: () => void;
    /** Сохранение формы: создание (formBlock === null) или обновление. true — успех. */
    handleFormSubmit: (payload: {
        imageUrl: string;
        text: string | null;
        grammarTypeId: number,
    }) => Promise<boolean>;
    confirmDelete: () => Promise<void>;
}

/** Страница «Теория»: список блоков + формы создания/редактирования и подтверждение удаления. */
export function useTheoryBlocksPage(): UseTheoryBlocksPageResult {
    const { blocks, isLoading, error: listError, createBlock, updateBlock, deleteBlock } = useTheoryBlocks();
    const [formBlock, setFormBlock] = useState<TheoryBlockDto | null>(null);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [deletingBlock, setDeletingBlock] = useState<TheoryBlockDto | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const openCreateForm = useCallback(() => {
        setFormBlock(null);
        setIsFormOpen(true);
    }, []);

    const openEditForm = useCallback((block: TheoryBlockDto) => {
        setFormBlock(block);
        setIsFormOpen(true);
    }, []);

    const closeForm = useCallback(() => {
        setIsFormOpen(false);
        setFormBlock(null);
    }, []);

    const requestDelete = useCallback((block: TheoryBlockDto) => {
        setDeletingBlock(block);
    }, []);

    const cancelDelete = useCallback(() => {
        setDeletingBlock(null);
    }, []);

    const handleFormSubmit = useCallback(async (payload: {
        imageUrl: string;
        text: string | null;
        grammarTypeId: number,
    }): Promise<boolean> => {
        setIsSaving(true);
        try {
            const saved = formBlock
                ? await updateBlock(formBlock.id, payload)
                : await createBlock(payload);
            if (saved) {
                setIsFormOpen(false);
                setFormBlock(null);
                return true;
            }
            return false;
        } finally {
            setIsSaving(false);
        }
    }, [createBlock, formBlock, updateBlock]);

    const confirmDelete = useCallback(async () => {
        if (!deletingBlock) {
            return;
        }
        setIsDeleting(true);
        try {
            const deleted = await deleteBlock(deletingBlock.id);
            if (deleted) {
                setDeletingBlock(null);
            }
        } finally {
            setIsDeleting(false);
        }
    }, [deleteBlock, deletingBlock]);

    return {
        blocks,
        isLoading,
        error: listError,
        formBlock,
        isFormOpen,
        deletingBlock,
        isSaving,
        isDeleting,
        openCreateForm,
        openEditForm,
        closeForm,
        requestDelete,
        cancelDelete,
        handleFormSubmit,
        confirmDelete,
    };
}
