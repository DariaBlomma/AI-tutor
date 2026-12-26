// Функции для HTML-значений rich-text редактора (BaseRichTextEditor) и их показа
// (BaseRichTextViewer): проверка пустоты по тексту, старые чисто-текстовые данные с переносами
// строк и разбор HTML в безопасное для React дерево.
import type { RichTextNode, RichTextTag } from '@/shared/types';
import { RICH_TEXT_COLORS } from '@/shared/data';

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
 * Чистый текст -> HTML с сохранением переносов: пустая строка -> новый абзац, одиночный
 * перенос -> <br>. Текст всегда экранируется — в отличие от toRichTextHtml, разметки в нём не ищут.
 */
export function plainTextToRichTextHtml(value: string): string {
    if (!value) return '';

    return value
        .replace(/\r\n?/g, '\n')
        .replace(/[ \t]*\n[ \t]*/g, '\n')
        .split(/\n{2,}/)
        .map((paragraph) => `<p>${escapeHtml(paragraph.trim()).replace(/\n/g, '<br>')}</p>`)
        .join('');
}

/**
 * Значение для редактора: HTML остаётся как есть, чистый текст (старые данные) превращается
 * в HTML с сохранением переносов.
 */
export function toRichTextHtml(value: string): string {
    if (!value || LOOKS_LIKE_HTML.test(value)) return value;

    return plainTextToRichTextHtml(value);
}

// Теги, которые показывает BaseRichTextViewer, — ровно набор rich-text редактора.
const RICH_TEXT_TAGS: ReadonlySet<string> = new Set(['p', 'br', 'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'u']);

// Цветные span показываются только с цветом из палитры разметки устной части (RICH_TEXT_COLORS);
// span с прочими стилями/цветами разворачивается — показываем его содержимое без атрибутов.
// Канонический ключ цвета — «r,g,b»: Tiptap сохраняет цвет в формате браузера (rgb(255, 0, 0)),
// палитра задана HEX — оба вида сверяются с палитрой.

/** «r,g,b» из HEX (#f00 / #ff0000); не-HEX -> null. */
function hexToRgbKey(hex: string): string | null {
    const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(hex);
    if (!match) return null;
    const digits = match[1].length === 3
        ? match[1].split('').map((char) => char + char).join('')
        : match[1];
    const value = parseInt(digits, 16);
    return `${(value >> 16) & 255},${(value >> 8) & 255},${value & 255}`;
}

/** Канонические ключи цветов палитры: «r,g,b» -> HEX палитры (то, что показываем в выводе). */
const PALETTE_COLORS_BY_RGB_KEY: ReadonlyMap<string, string> = new Map(
    RICH_TEXT_COLORS.map((option) => {
        const key = hexToRgbKey(option.value.toLowerCase());
        return key ? [key, option.value] : null;
    }).filter((entry): entry is [string, string] => entry !== null),
);

/**
 * Цвет из inline-стиля span (style="color: …"), если он из палитры разметки; иначе null.
 * Возвращает HEX палитры (канонический вид). Принимаются HEX и rgb()/rgba() — так цвет
 * нормализует браузер при сохранении из Tiptap.
 */
export function parseRichTextColor(style: string | null): string | null {
    if (!style) return null;
    const match = /(?:^|;)\s*color\s*:\s*([^;]+)/i.exec(style);
    if (!match) return null;
    const value = match[1].trim().toLowerCase();
    if (value.startsWith('#')) {
        const key = hexToRgbKey(value);
        return key ? PALETTE_COLORS_BY_RGB_KEY.get(key) ?? null : null;
    }
    const rgbMatch = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*([^)]+))?\)$/.exec(value);
    if (!rgbMatch) return null;
    // Полупрозрачный цвет палитре не соответствует.
    if (rgbMatch[4] !== undefined && rgbMatch[4] !== '1') return null;
    return PALETTE_COLORS_BY_RGB_KEY.get(`${rgbMatch[1]},${rgbMatch[2]},${rgbMatch[3]}`) ?? null;
}

// Прочие теги разворачиваются (показываем их текст), а содержимое этих пропускается целиком.
const SKIPPED_TAGS: ReadonlySet<string> = new Set([
    'script', 'style', 'iframe', 'object', 'embed', 'noscript', 'template', 'svg', 'math', 'head', 'title',
]);

/**
 * Разбор HTML (или чистого текста с переносами строк) в дерево для показа: остаются только
 * теги из RICH_TEXT_TAGS и текст, атрибуты отбрасываются. Пустое значение -> [].
 */
export function parseRichText(html: string): RichTextNode[] {
    const source = toRichTextHtml(html);
    if (typeof DOMParser === 'undefined' || isRichTextBlank(source)) return [];
    return readNodes(new DOMParser().parseFromString(source, 'text/html').body);
}

function readNodes(parent: Node): RichTextNode[] {
    const nodes: RichTextNode[] = [];
    parent.childNodes.forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE) {
            const text = node.textContent ?? '';
            // Переносы и отступы между блочными тегами — оформление разметки, а не текст.
            if (text.trim() || !text.includes('\n')) nodes.push({ type: 'text', text });
            return;
        }
        if (node.nodeType !== Node.ELEMENT_NODE) return;

        const tag = (node as Element).localName.toLowerCase();
        if (SKIPPED_TAGS.has(tag)) return;

        if (tag === 'br') {
            nodes.push({ type: 'element', tag: 'br', children: [] });
        } else if (tag === 'span') {
            const color = parseRichTextColor((node as Element).getAttribute('style'));
            if (color) {
                nodes.push({ type: 'element', tag: 'span', color, children: readNodes(node) });
            } else {
                nodes.push(...readNodes(node));
            }
        } else if (RICH_TEXT_TAGS.has(tag)) {
            nodes.push({ type: 'element', tag: tag as RichTextTag, children: readNodes(node) });
        } else {
            nodes.push(...readNodes(node));
        }
    });
    return nodes;
}
