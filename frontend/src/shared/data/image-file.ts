export const IMAGE_FILE_MAX_SIZE_MB = 10;
export const IMAGE_FILE_MAX_SIZE_BYTES = IMAGE_FILE_MAX_SIZE_MB * 1024 * 1024;

// jpeg — основное расширение, jpeg-вариант принимаем тоже (бэк сохранит как jpg).
export const IMAGE_FILE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'] as const;
/** SVG принимает только админ (редактор уроков) и только после проверки на беке. */
export const IMAGE_FILE_EXTENSIONS_WITH_SVG = [...IMAGE_FILE_EXTENSIONS, 'svg'] as const;

export const IMAGE_FILE_ACCEPT = '.jpg,.jpeg,.png,.webp';
export const IMAGE_FILE_ACCEPT_WITH_SVG = `${IMAGE_FILE_ACCEPT},.svg`;
