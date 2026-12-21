import { AUDIO_FILE_EXTENSIONS, AUDIO_FILE_MAX_SIZE_BYTES, AUDIO_FILE_MAX_SIZE_MB } from '@/shared/data';
import type { AudioFileUploadDto } from '@/shared/types';

// Работа с аудиофайлами: клиентская проверка перед загрузкой на сервер и форматирование размера.

/** Ошибка недопустимого файла (расширение, размер) либо null — файл можно загружать. */
export function validateAudioFile(file: File): string | null {
    const extension = file.name.includes('.') ? file.name.split('.').pop()?.toLowerCase() : '';
    if (!extension || !(AUDIO_FILE_EXTENSIONS as readonly string[]).includes(extension)) {
        return 'Поддерживаются только аудиоформаты MP3, M4A, OGG и WebM.';
    }
    if (file.size === 0) {
        return 'Файл пустой.';
    }
    if (file.size > AUDIO_FILE_MAX_SIZE_BYTES) {
        return `Файл больше ${AUDIO_FILE_MAX_SIZE_MB} МБ — уменьшите размер или сожмите аудио.`;
    }
    return null;
}

/** Размер файла для UI: «240 КБ», «2,4 МБ». */
export function formatFileSize(bytes: number): string {
    if (bytes < 1024 * 1024) {
        return `${Math.max(1, Math.round(bytes / 1024))} КБ`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} МБ`;
}

/** Как выглядит локальный файл в поле, пока он грузится на сервер (метаданных с бека ещё нет). */
export function toUploadingAudioFile(file: File): AudioFileUploadDto {
    return {
        publicId: '',
        url: '',
        originalFilename: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
    };
}
