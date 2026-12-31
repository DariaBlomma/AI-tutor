import {
    IMAGE_FILE_EXTENSIONS,
    IMAGE_FILE_EXTENSIONS_WITH_SVG,
    IMAGE_FILE_MAX_SIZE_BYTES,
    IMAGE_FILE_MAX_SIZE_MB,
} from '@/shared/data';
import type { ImageFileUploadDto } from '@/shared/types';

// Работа с картинками: клиентская проверка перед загрузкой на сервер.

/**
 * Ошибка недопустимого файла (расширение, размер) либо null — файл можно загружать.
 * SVG разрешён только там, где поле его допускает (админ в редакторе уроков); учителю
 * попытка грузить SVG — отдельная понятная ошибка, бэк её продублирует.
 */
export function validateImageFile(file: File, allowSvg = false): string | null {
    const extension = file.name.includes('.') ? file.name.split('.').pop()?.toLowerCase() : '';
    if (extension === 'svg') {
        return allowSvg ? null : 'Загружать SVG может только администратор.';
    }
    const allowed = allowSvg ? IMAGE_FILE_EXTENSIONS_WITH_SVG : IMAGE_FILE_EXTENSIONS;
    if (!extension || !(allowed as readonly string[]).includes(extension)) {
        return allowSvg
            ? 'Поддерживаются только форматы JPEG, PNG, WebP и SVG.'
            : 'Поддерживаются только форматы JPEG, PNG и WebP.';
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
