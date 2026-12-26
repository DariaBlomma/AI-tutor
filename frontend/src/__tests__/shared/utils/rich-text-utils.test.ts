// @vitest-environment jsdom
import {
    isRichTextBlank,
    normalizeRichText,
    parseRichText,
    parseRichTextColor,
    plainTextToRichTextHtml,
    toRichTextHtml,
} from '@/shared/utils';

describe('plainTextToRichTextHtml', () => {
    it('converts paragraphs and line breaks, always escaping the text', () => {
        expect(plainTextToRichTextHtml('первый абзац\nвторая строка\r\n\r\n  <b>не жирный</b> &amp;  '))
            .toStrictEqual('<p>первый абзац<br>вторая строка</p><p>&lt;b&gt;не жирный&lt;/b&gt; &amp;amp;</p>');
    });

    it('returns an empty string for empty input', () => {
        expect(plainTextToRichTextHtml('')).toStrictEqual('');
    });
});

describe('toRichTextHtml', () => {
    it('keeps HTML as is and converts plain text with the shared conversion', () => {
        expect(toRichTextHtml('<p>уже html</p>')).toStrictEqual('<p>уже html</p>');
        expect(toRichTextHtml('строка\nещё строка')).toStrictEqual(plainTextToRichTextHtml('строка\nещё строка'));
        expect(toRichTextHtml('')).toStrictEqual('');
    });
});

describe('isRichTextBlank', () => {
    it('treats empty markup as blank', () => {
        expect(isRichTextBlank('')).toStrictEqual(true);
        expect(isRichTextBlank('   ')).toStrictEqual(true);
        expect(isRichTextBlank('<p></p>')).toStrictEqual(true);
        expect(isRichTextBlank('<p><br></p>')).toStrictEqual(true);
        expect(isRichTextBlank('<p>  </p>')).toStrictEqual(true);
    });

    it('treats any visible text as non-blank', () => {
        expect(isRichTextBlank('<p>текст</p>')).toStrictEqual(false);
        expect(isRichTextBlank('<p><span style="color:#FF0000">ошибка</span></p>')).toStrictEqual(false);
    });
});

describe('normalizeRichText', () => {
    it('normalizes blank markup to an empty string', () => {
        expect(normalizeRichText('<p></p>')).toStrictEqual('');
        expect(normalizeRichText('<p><br></p>')).toStrictEqual('');
    });

    it('keeps non-blank HTML as is', () => {
        expect(normalizeRichText('<p>текст</p>')).toStrictEqual('<p>текст</p>');
    });
});

describe('parseRichTextColor', () => {
    it('returns the canonical palette color for HEX styles', () => {
        expect(parseRichTextColor('color: #00B050')).toStrictEqual('#00B050');
        expect(parseRichTextColor('color:#92D050;')).toStrictEqual('#92D050');
        expect(parseRichTextColor('font-size:12px; color:#0070C0')).toStrictEqual('#0070C0');
        expect(parseRichTextColor('color:#f00')).toStrictEqual('#FF0000');
    });

    it('accepts rgb() — the browser-normalized form Tiptap saves', () => {
        expect(parseRichTextColor('color: rgb(255, 0, 0);')).toStrictEqual('#FF0000');
        expect(parseRichTextColor('color: rgb(0, 176, 80);')).toStrictEqual('#00B050');
        expect(parseRichTextColor('color: rgb(146,208,80);')).toStrictEqual('#92D050');
        expect(parseRichTextColor('color: rgba(255, 0, 0, 1)')).toStrictEqual('#FF0000');
    });

    it('returns null for colors outside the palette', () => {
        expect(parseRichTextColor('color:#123456')).toStrictEqual(null);
        expect(parseRichTextColor('color: rgb(1, 2, 3);')).toStrictEqual(null);
        expect(parseRichTextColor('color: rgba(255, 0, 0, 0.5)')).toStrictEqual(null);
        expect(parseRichTextColor('color:red')).toStrictEqual(null);
    });

    it('returns null when there is no color in the style', () => {
        expect(parseRichTextColor('font-weight:bold')).toStrictEqual(null);
        expect(parseRichTextColor(null)).toStrictEqual(null);
    });
});

describe('parseRichText', () => {
    it('keeps a span with an allowed palette color and exposes the color', () => {
        expect(parseRichText('<p><span style="color: #00B050">слово</span></p>')).toStrictEqual([
            {
                type: 'element',
                tag: 'p',
                children: [
                    {
                        type: 'element',
                        tag: 'span',
                        color: '#00B050',
                        children: [{ type: 'text', text: 'слово' }],
                    },
                ],
            },
        ]);
    });

    it('keeps a span with a browser-normalized rgb color from the palette', () => {
        expect(parseRichText('<p><span style="color: rgb(255, 0, 0);">слово</span></p>')).toStrictEqual([
            {
                type: 'element',
                tag: 'p',
                children: [
                    {
                        type: 'element',
                        tag: 'span',
                        color: '#FF0000',
                        children: [{ type: 'text', text: 'слово' }],
                    },
                ],
            },
        ]);
    });

    it('keeps nested formatting inside a colored span', () => {
        expect(parseRichText('<p><span style="color:#FF0000"><strong>слово</strong></span></p>')).toStrictEqual([
            {
                type: 'element',
                tag: 'p',
                children: [
                    {
                        type: 'element',
                        tag: 'span',
                        color: '#FF0000',
                        children: [{ type: 'element', tag: 'strong', children: [{ type: 'text', text: 'слово' }] }],
                    },
                ],
            },
        ]);
    });

    it('unwraps a span with a color outside the palette, keeping the text', () => {
        expect(parseRichText('<p><span style="color:#123456">текст</span></p>')).toStrictEqual([
            { type: 'element', tag: 'p', children: [{ type: 'text', text: 'текст' }] },
        ]);
    });

    it('unwraps a span with a non-color style, keeping the text', () => {
        expect(parseRichText('<p><span style="font-weight:bold">жирный</span></p>')).toStrictEqual([
            { type: 'element', tag: 'p', children: [{ type: 'text', text: 'жирный' }] },
        ]);
    });

    it('converts legacy plain text with line breaks into paragraphs', () => {
        expect(parseRichText('строка\nещё строка')).toStrictEqual([
            {
                type: 'element',
                tag: 'p',
                children: [
                    { type: 'text', text: 'строка' },
                    { type: 'element', tag: 'br', children: [] },
                    { type: 'text', text: 'ещё строка' },
                ],
            },
        ]);
    });

    it('returns an empty tree for blank input', () => {
        expect(parseRichText('')).toStrictEqual([]);
        expect(parseRichText('<p></p>')).toStrictEqual([]);
    });
});
