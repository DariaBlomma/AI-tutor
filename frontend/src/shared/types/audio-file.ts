/**
 * POST /api/audio/files/upload и GET /api/audio/files/{publicId}/meta -> AudioFileUploadResponse
 * (com.aitutor.backend.dto.audio.AudioFileUploadResponse) — аудиофайл, загруженный на сервер.
 */
export interface AudioFileUploadDto {
    publicId: string;
    /** Канонический относительный URL (/audio/files/{publicId}) — записывается в tasks.context.audioUrl как есть. */
    url: string;
    /** Имя файла у загрузившего — только для показа в UI. */
    originalFilename: string;
    /** MIME, определённый бэкендом по содержимому файла. */
    mimeType: string;
    sizeBytes: number;
}

/**
 * Состояние поля загрузки аудио:
 * idle — файл не выбран; loading — читаются метаданные уже загруженного файла (редактирование задания);
 * uploading — файл грузится на сервер; done — файл загружен; error — недопустимый файл или сбой загрузки.
 */
export type AudioUploadStatus = 'idle' | 'loading' | 'uploading' | 'done' | 'error';

export interface AudioUploadState {
    status: AudioUploadStatus;
    /** Прогресс загрузки на сервер, 0–100 (только при status = 'uploading'). */
    progress: number;
    /** Файл поля: загружаемый (имя и размер локального файла) либо загруженный; null — неизвестен. */
    file: AudioFileUploadDto | null;
    /** Текст ошибки: недопустимый файл или сбой загрузки. */
    error: string | null;
}

/** Параметры useAudioFileUpload: текущее значение поля и колбэки формы (должны быть стабильными). */
export interface UseAudioFileUploadParams {
    /** Канонический URL уже загруженного файла (/audio/files/{publicId}); пусто — файл не выбран. */
    value: string;
    /** Файл загружен на сервер: форму нужно продолжать с этим URL (он уйдёт в tasks.context.audioUrl). */
    onUploaded: (url: string) => void;
    /** Файл убран из поля. */
    onRemoved: () => void;
    /** Загрузка началась/закончилась: форму нельзя отправлять, пока файл грузится. */
    onUploadingChange?: (uploading: boolean) => void;
}

export interface UseAudioFileUploadResult {
    state: AudioUploadState;
    /** Проверить файл и загрузить на сервер; ошибка валидации или загрузки попадает в state. */
    upload: (file: File) => void;
    /** Убрать файл: запросить удаление с сервера и сбросить поле. */
    remove: () => void;
}

/** Пропсы BaseAudioUpload. */
export interface BaseAudioUploadProps extends UseAudioFileUploadParams {
    /** Лейбл над полем. */
    label?: string;
    /** Красная звёздочка перед лейблом. */
    isRequired?: boolean;
    /** Текст ошибки поля — рендерит само поле. */
    error?: string;
    /** Блокировка: показываются только имя и размер файла, без действий. */
    disabled?: boolean;
}
