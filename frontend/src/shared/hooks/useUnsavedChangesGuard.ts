import { useCallback } from 'react';
import { useBlocker } from '@tanstack/react-router';

/**
 * Защита от ухода с несохранёнными данными: переход внутри приложения (ссылки меню, «Назад»,
 * history) блокируется и ждёт решения — confirm-модалка зовёт proceed()/reset(); закрытие и
 * обновление вкладки показывает стандартный вопрос браузера. Пока guard выключен, ничего не мешает.
 */
export function useUnsavedChangesGuard(hasUnsaved: boolean) {
    const shouldBlockFn = useCallback(() => true, []);
    const enableBeforeUnload = useCallback(() => hasUnsaved, [hasUnsaved]);

    return useBlocker({
        shouldBlockFn,
        enableBeforeUnload,
        withResolver: true,
        disabled: !hasUnsaved,
    });
}
