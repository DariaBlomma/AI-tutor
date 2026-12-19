// Функции для HTML-значений rich-text редактора (BaseRichTextEditor) и их показа
// (BaseRichTextViewer): проверка пустоты по тексту, старые чисто-текстовые данные с переносами
// строк и разбор HTML в безопасное для React дерево.
import type { RichTextNode, RichTextTag } from '@/shared/types';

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

// Теги, которые показывает BaseRichTextViewer, — ровно набор rich-text редактора.
const RICH_TEXT_TAGS: ReadonlySet<string> = new Set(['p', 'br', 'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'u']);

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
        } else if (RICH_TEXT_TAGS.has(tag)) {
            nodes.push({ type: 'element', tag: tag as RichTextTag, children: readNodes(node) });
        } else {
            nodes.push(...readNodes(node));
        }
    });
    return nodes;
}
