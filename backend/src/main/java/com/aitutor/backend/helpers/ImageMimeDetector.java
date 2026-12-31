package com.aitutor.backend.helpers;

/**
 * Определение MIME картинки (только строгий вариант для валидации upload: JPEG / PNG / WebP / SVG).
 * GIF не принимается — не нужен для материала заданий. SVG принимается, но только от админа и
 * только после проверки SvgSanitizer (вектор с возможными внешними ссылками, небезопасен при
 * выдаче). Неизвестная сигнатура — null.
 */
public final class ImageMimeDetector {

    public static final String SVG_MIME = "image/svg+xml";

    /** Сколько байтов читать для поиска начала SVG-разметки (XML-декларация, комментарии, пробелы). */
    private static final int SVG_SNIFF_LENGTH = 1024;

    private ImageMimeDetector() {
    }

    /** MIME по сигнатуре первых байтов; неизвестная — null. */
    public static String detectStrict(byte[] bytes) {
        if (bytes == null || bytes.length < 12) {
            return null;
        }
        // JPEG: SOI-маркер FFD8FF.
        if ((bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xFF) == 0xD8 && (bytes[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        // PNG: 89 50 4E 47 0D 0A 1A 0A.
        if ((bytes[0] & 0xFF) == 0x89 && bytes[1] == 'P' && bytes[2] == 'N' && bytes[3] == 'G'
                && (bytes[4] & 0xFF) == 0x0D && (bytes[5] & 0xFF) == 0x0A
                && (bytes[6] & 0xFF) == 0x1A && (bytes[7] & 0xFF) == 0x0A) {
            return "image/png";
        }
        // WebP: RIFF....WEBP.
        if (bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P') {
            return "image/webp";
        }
        if (isSvg(bytes)) {
            return SVG_MIME;
        }
        return null;
    }

    /**
     * Похоже ли начало на SVG: это текст (в отличие от растровых форматов), среди первых байтов
     * встречается открывающий тег <svg. Кандидат далее целиком проверяет SvgSanitizer: случайный
     * текст со строкой «<svg» разбор не пройдёт. Регистр не важен: XML-теги чувствительны к
     * регистру, но проверка здесь только ориентир, а не допуск.
     */
    private static boolean isSvg(byte[] bytes) {
        int length = Math.min(bytes.length, SVG_SNIFF_LENGTH);
        StringBuilder prefix = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            char c = (char) (bytes[i] & 0xFF);
            if (c == '<' || (c >= 0x20 && c < 0x7F)) {
                prefix.append(Character.toLowerCase(c));
            }
        }
        return prefix.indexOf("<svg") >= 0;
    }
}
