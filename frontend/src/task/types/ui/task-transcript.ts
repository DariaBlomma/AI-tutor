export interface TaskTranscriptProps {
    /**
     * Расшифровка записи (tasks.context.transcript): HTML из rich-text редактора или чистый текст
     * с переносами строк. Пустая расшифровка не рендерится.
     */
    transcript?: string | null;
    /** Дополнительный класс к контейнеру (отступ от соседних блоков задаёт страница). */
    className?: string;
}

/** Пропсы TaskDescriptionView: rich-описание задания монолога (tasks.context.description, HTML). */
export interface TaskDescriptionViewProps {
    /** Описание задания (rich-текст); пустое не рендерится. */
    description?: string | null;
    /** Дополнительный класс к контейнеру (отступ от соседних блоков задаёт страница). */
    className?: string;
}

/** Пропсы TaskCriteriaBlock: критерии оценки экзамен-механики (exam_mechanics.criteria, HTML). */
export interface TaskCriteriaBlockProps {
    /** Критерии (rich-текст); пустые/отсутствующие не рендерятся. */
    criteria?: string | null;
    /** Дополнительный класс к контейнеру (отступ от соседних блоков задаёт страница). */
    className?: string;
}

/** Пропсы TaskImagesRow: картинки задания (tasks.context.imageUrls). */
export interface TaskImagesRowProps {
    /** URL картинок (файлы на сервере); пустой список не рендерится. */
    imageUrls?: string[] | null;
    /** Дополнительный класс к контейнеру (отступ от соседних блоков задаёт страница). */
    className?: string;
}

/** Пропсы TaskEssayVariants: материал эссе (tasks.context, type=ESSAY). */
export interface TaskEssayVariantsProps {
    /** Описание варианта «Таблица» (tasks.context.tableDescription); пустое не рендерится. */
    tableDescription?: string | null;
    /** Описание варианта «График» (tasks.context.chartDescription); пустое не рендерится. */
    chartDescription?: string | null;
    /** Картинки [таблица, график] (tasks.context.imageUrls). */
    imageUrls?: string[] | null;
    /** Дополнительный класс к контейнеру (отступ от соседних блоков задаёт страница). */
    className?: string;
}
