// Типы вкладки «Теория» (библиотека блоков теории учителя).
// Вьюха страницы данных не принимает — сама поднимает их хуком useTheoryBlocksPage.

import type { TheoryBlockDto } from '@/lesson/types';

/** Пропсы формы блока теории (создание/редактирование в модалке). */
export interface LessonTheoryFormProps {
    /** Блок в режиме редактирования; null — создание. */
    block: TheoryBlockDto | null;
    isSubmitting: boolean;
    error: string | null;
    onSubmit: (payload: { imageUrl: string; text: string | null; grammarTypeId: number }) => void;
    onCancel: () => void;
}
