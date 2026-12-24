import { IMAGE_FILE_EXTENSIONS, IMAGE_FILE_MAX_SIZE_BYTES, IMAGE_FILE_MAX_SIZE_MB } from '@/shared/data';
import type { ImageFileUploadDto } from '@/shared/types';

// Работа с картинками: клиентская проверка перед загрузкой на сервер.

/** Ошибка недопустимого файла (расширение, размер) либо null — файл можно загружать. */
export function validateImageFile(file: File): string | null {
    const extension = file.name.includes('.') ? file.name.split('.').pop()?.toLowerCase() : '';
    if (!extension || !(IMAGE_FILE_EXTENSIONS as readonly string[]).includes(extension)) {
        return 'Поддерживаются только форматы JPEG, PNG и WebP.';
    }
    if (file.size === 0) {
        return 'Файл пустой.';
    }
    if (file.size > IMAGE_FILE_MAX_SIZE_BYTES) {
        return `Файл больше ${IMAGE_FILE_MAX_SIZE_MB} МБ — уменьшите размер картинки.`;
    }
    return null;
}

/** Как выглядит локальный файл в поле, пока он грузится на сервер (метаданных с бека ещё нет). */
export function toUploadingImageFile(file: File): ImageFileUploadDto {
    return {
        publicId: '',
        url: '',
        originalFilename: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
    };
}
