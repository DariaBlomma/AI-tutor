import { useCallback, useEffect, useState } from 'react';

import { extractErrorMessage } from '@/core/api/utils/errors';
import { TheoryService } from '@/lesson/services/TheoryService.ts';
import type { TheoryBlockDto, TheoryBlockPayload } from '@/lesson/types';

export interface UseTheoryBlocksResult {
    /** Блоки теории учителя (новые сначала). */
    blocks: TheoryBlockDto[];
    isLoading: boolean;
    error: string | null;
    /** Создание блока; возвращает созданный DTO или null при ошибке (error заполнен). */
    createBlock: (payload: TheoryBlockPayload) => Promise<TheoryBlockDto | null>;
    /** Обновление блока; возвращает обновлённый DTO или null при ошибке. */
    updateBlock: (id: number, payload: TheoryBlockPayload) => Promise<TheoryBlockDto | null>;
    /** Мягкое удаление блока; false при ошибке (error заполнен). */
    deleteBlock: (id: number) => Promise<boolean>;
}

/** Библиотека блоков теории учителя: список + CRUD. После мутаций список перечитывается. */
export function useTheoryBlocks(): UseTheoryBlocksResult {
    const [blocks, setBlocks] = useState<TheoryBlockDto[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setIsLoading(true);
        try {
            const data = await TheoryService.list();
            setBlocks(data);
            setError(null);
        } catch (e) {
            setError(extractErrorMessage(e as Error));
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const createBlock = useCallback(async (payload: TheoryBlockPayload): Promise<TheoryBlockDto | null> => {
        setError(null);
        try {
            const created = await TheoryService.create(payload);
            await load();
            return created;
        } catch (e) {
            setError(extractErrorMessage(e as Error));
            return null;
        }
    }, [load]);

    const updateBlock = useCallback(async (id: number, payload: TheoryBlockPayload): Promise<TheoryBlockDto | null> => {
        setError(null);
        try {
            const updated = await TheoryService.update(id, payload);
            await load();
            return updated;
        } catch (e) {
            setError(extractErrorMessage(e as Error));
            return null;
        }
    }, [load]);

    const deleteBlock = useCallback(async (id: number): Promise<boolean> => {
        setError(null);
        try {
            await TheoryService.delete(id);
            await load();
            return true;
        } catch (e) {
            setError(extractErrorMessage(e as Error));
            return false;
        }
    }, [load]);

    return { blocks, isLoading, error, createBlock, updateBlock, deleteBlock };
}
