/**
 * Дерево rich-text для показа (BaseRichTextViewer): текст и элементы разрешённых тегов.
 * Атрибутов нет — дерево безопасно собирать в React-элементы.
 * span — только из палитры разметки устной части (color в RichTextNode).
 */
export type RichTextTag = 'p' | 'br' | 'ul' | 'ol' | 'li' | 'strong' | 'b' | 'em' | 'i' | 'u' | 'span';

export type RichTextNode =
    | { type: 'text'; text: string }
    | {
          type: 'element';
          tag: RichTextTag;
          children: RichTextNode[];
          /** Цвет текста (HEX из палитры разметки); есть только у span из палитры. */
          color?: string;
      };
