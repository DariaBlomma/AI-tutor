package com.aitutor.backend.helpers;

/**
 * Определение MIME картинки по magic bytes (только строгий вариант для валидации upload:
 * JPEG / PNG / WebP). GIF и SVG не принимаются: GIF не нужен для материала заданий, SVG —
 * вектор с возможными внешними ссылками, небезопасен при выдаче. Неизвестная сигнатура — null.
 */
public final class ImageMimeDetector {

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
        return null;
    }
}
