/**
 * Дерево rich-text для показа (BaseRichTextViewer): текст и элементы разрешённых тегов.
 * Атрибутов нет — дерево безопасно собирать в React-элементы.
 */
export type RichTextTag = 'p' | 'br' | 'ul' | 'ol' | 'li' | 'strong' | 'b' | 'em' | 'i' | 'u';

export type RichTextNode =
    | { type: 'text'; text: string }
    | { type: 'element'; tag: RichTextTag; children: RichTextNode[] };
