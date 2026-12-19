// Функции для HTML-значений rich-text редактора (BaseRichTextEditor):
// проверка пустоты по тексту и показ старых чисто-текстовых данных с переносами строк.

// Удаляет все теги и неразрывные пробелы — остаётся только видимый текст.
const visibleText = (html: string): string =>
    html.replace(/<[^>]*>/g, ' ').replace(/&(nbsp|#160|#xa0);/gi, ' ').trim();

/** Пуст ли HTML по видимому тексту: '' / '<p></p>' / '<p><br></p>' / одни пробелы. */
export function isRichTextBlank(html: string): boolean {
    return visibleText(html).length === 0;
}

/** Значение редактора: пустый HTML -> '' (в форме и в данных не хранится '<p></p>'). */
export function normalizeRichText(html: string): string {
    return isRichTextBlank(html) ? '' : html;
}

const LOOKS_LIKE_HTML = /^\s*<[a-z!/][^>]*>/i;

function escapeHtml(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Значение для редактора: HTML остаётся как есть, чистый текст (старые данные) превращается
 * в HTML с сохранением переносов: пустая строка -> новый абзац, одиночный перенос -> <br>.
 */
export function toRichTextHtml(value: string): string {
    if (!value || LOOKS_LIKE_HTML.test(value)) return value;

    return value
        .replace(/\r\n?/g, '\n')
        .replace(/[ \t]*\n[ \t]*/g, '\n')
        .split(/\n{2,}/)
        .map((paragraph) => `<p>${escapeHtml(paragraph.trim()).replace(/\n/g, '<br>')}</p>`)
        .join('');
}
