// Ограничения загружаемых аудиофайлов — зеркалят валидацию бэка (AudioFileService).

export const AUDIO_FILE_MAX_SIZE_MB = 25;
export const AUDIO_FILE_MAX_SIZE_BYTES = AUDIO_FILE_MAX_SIZE_MB * 1024 * 1024;

/** Разрешённые расширения; реальный формат бэк проверяет по содержимому файла. */
export const AUDIO_FILE_EXTENSIONS = ['mp3', 'm4a', 'ogg', 'webm'] as const;

/** Атрибут accept для выбора файла. */
export const AUDIO_FILE_ACCEPT = '.mp3,.m4a,.ogg,.webm';
