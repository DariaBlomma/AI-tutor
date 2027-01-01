import { describe, expect, it } from 'vitest';
import { validateImageFile } from '@/shared/utils';

// Клиентская проверка картинок перед загрузкой: SVG допускается только там, где поле его
// разрешает (админ в редакторе уроков); остальным — отдельная понятная ошибка.
const PNG = (size = 10) => new File(['x'.repeat(size)], 'image.png', { type: 'image/png' });
const SVG = (name = 'image.svg', size = 10) => new File(['<svg/>'.repeat(size)], name, { type: 'image/svg+xml' });

describe('validateImageFile', () => {
    it('raster file passes', () => {
        expect(validateImageFile(PNG(), false)).toBeNull();
        expect(validateImageFile(PNG(), true)).toBeNull();
    });

    it('svg passes only with allowSvg', () => {
        expect(validateImageFile(SVG(), true)).toBeNull();
        expect(validateImageFile(SVG(), false)).toBe('Загружать SVG может только администратор.');
    });

    it('unsupported extension error depends on allowSvg', () => {
        const gif = new File(['x'], 'image.gif', { type: 'image/gif' });
        expect(validateImageFile(gif, false)).toBe('Поддерживаются только форматы JPEG, PNG и WebP.');
        expect(validateImageFile(gif, true)).toBe('Поддерживаются только форматы JPEG, PNG, WebP и SVG.');
    });

    it('svg without extension in name is not svg', () => {
        const noExt = new File(['<svg/>'], 'svgfile', { type: 'image/svg+xml' });
        expect(validateImageFile(noExt, true)).toBe('Поддерживаются только форматы JPEG, PNG, WebP и SVG.');
    });

    it('empty file rejected', () => {
        const empty = new File([], 'image.png', { type: 'image/png' });
        expect(validateImageFile(empty, false)).toBe('Файл пустой.');
    });

    it('oversized file rejected', () => {
        expect(validateImageFile(PNG(11 * 1024 * 1024), false)).toBe(
            'Файл больше 10 МБ — уменьшите размер картинки.',
        );
    });
});
