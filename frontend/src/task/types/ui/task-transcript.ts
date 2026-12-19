export interface TaskTranscriptProps {
    /**
     * Расшифровка записи (tasks.context.transcript): HTML из rich-text редактора или чистый текст
     * с переносами строк. Пустая расшифровка не рендерится.
     */
    transcript?: string | null;
    /** Дополнительный класс к контейнеру (отступ от соседних блоков задаёт страница). */
    className?: string;
}
