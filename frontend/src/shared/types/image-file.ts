/**
 * POST /api/image/files/upload и GET /api/image/files/{publicId}/meta -> ImageFileUploadResponse
 * (com.aitutor.backend.dto.image.ImageFileUploadResponse) — картинка, загруженная на сервер.
 */
export interface ImageFileUploadDto {
    publicId: string;
    /** Канонический относительный URL (/image/files/{publicId}) — записывается в tasks.context.imageUrls как есть. */
    url: string;
    /** Имя файла у загрузившего — только для показа в UI. */
    originalFilename: string;
    /** MIME, определённый бэкендом по содержимому файла. */
    mimeType: string;
    sizeBytes: number;
}

/**
 * Состояние поля загрузки картинки:
 * idle — файл не выбран; loading — читаются метаданные уже загруженного файла (редактирование задания);
 * uploading — файл грузится на сервер; done — файл загружен; error — недопустимый файл или сбой загрузки.
 */
export type ImageUploadStatus = 'idle' | 'loading' | 'uploading' | 'done' | 'error';

export interface ImageUploadState {
    status: ImageUploadStatus;
    /** Прогресс загрузки на сервер, 0–100 (только при status = 'uploading'). */
    progress: number;
    /** Файл поля: загружаемый (имя и размер локального файла) либо загруженный; null — неизвестен. */
    file: ImageFileUploadDto | null;
    /** Текст ошибки: недопустимый файл или сбой загрузки. */
    error: string | null;
}

/** Параметры useImageFileUpload: текущее значение поля и колбэки формы (должны быть стабильными). */
export interface UseImageFileUploadParams {
    /** Канонический URL уже загруженного файла (/image/files/{publicId}); пусто — файл не выбран. */
    value: string;
    /** Файл загружен на сервер: форму нужно продолжать с этим URL (он уйдёт в tasks.context.imageUrls). */
    onUploaded: (url: string) => void;
    /** Файл убран из поля. */
    onRemoved: () => void;
    /** Загрузка началась/закончилась: форму нельзя отправлять, пока файл грузится. */
    onUploadingChange?: (uploading: boolean) => void;
    /**
     * Поле принимает и SVG: только админ в редакторе уроков (бэк грузит SVG тоже только
     * от админа). По умолчанию — false, учителю попытка грузить SVG даёт понятную ошибку.
     */
    allowSvg?: boolean;
}

export interface UseImageFileUploadResult {
    state: ImageUploadState;
    /** Проверить файл и загрузить на сервер; ошибка валидации или загрузки попадает в state. */
    upload: (file: File) => void;
    /** Убрать файл: запросить удаление с сервера и сбросить поле. */
    remove: () => void;
}

/** Пропсы BaseImageUpload. */
export interface BaseImageUploadProps extends UseImageFileUploadParams {
    /** Лейбл над полем. */
    label?: string;
    /** Красная звёздочка перед лейблом. */
    isRequired?: boolean;
    /** Текст ошибки поля — рендерит само поле. */
    error?: string;
    /** Блокировка: показываются только имя и размер файла, без действий. */
    disabled?: boolean;
}
