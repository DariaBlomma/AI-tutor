// Блок теории из библиотеки учителей: DTO /api/theory (зеркало TheoryBlockResponse).

/** Блок теории: библиотека общая для всех учителей, менять может только владелец. */
export interface TheoryBlockDto {
    id: number;
    /** Устаревшее поле БД (nullable) — UI не показывает, блок = картинки + описание. */
    title: string | null;
    /** Картинки блока (канонические URL /image/files/{publicId}, минимум одна). */
    images: string[];
    text: string | null;
    /** Грамматический тип (task_types) — по нему страница теории фильтрует список. */
    grammarTypeId: number;
    /** Создан ли блок текущим учителем (редактирование/удаление — только у владельца). */
    isOwned: boolean;
    createdAt: string;
    updatedAt: string;
}

/** Пейлоад создания/обновления блока теории (зеркало TheoryBlockRequest). */
export interface TheoryBlockPayload {
    images: string[];
    text: string | null;
    grammarTypeId: number;
}
