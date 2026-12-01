package com.aitutor.backend.helpers;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

/**
 * Определение MIME аудио по magic bytes и распознавание HTML-заглушек Google Диска
 * (закрытый/удалённый файл Google отдаёт HTML вместо байтов — такое нельзя отдавать как аудио).
 */
public final class AudioMimeDetector {

    private AudioMimeDetector() {
    }

    /** MIME по сигнатуре первых байтов (mp3/wav/ogg/mp4/flac); неизвестное — audio/mpeg. */
    public static String detect(byte[] bytes) {
        if (bytes == null || bytes.length < 4) {
            return "audio/mpeg";
        }
        // MP3: ID3-тег или sync-слово 0xFFEx.
        if ((bytes[0] == 'I' && bytes[1] == 'D' && bytes[2] == '3')
                || ((bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xE0) == 0xE0)) {
            return "audio/mpeg";
        }
        if (bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F') {
            return "audio/wav";
        }
        if (bytes[0] == 'O' && bytes[1] == 'g' && bytes[2] == 'g' && bytes[3] == 'S') {
            return "audio/ogg";
        }
        if (bytes.length >= 12 && bytes[4] == 'f' && bytes[5] == 't' && bytes[6] == 'y' && bytes[7] == 'p') {
            return "audio/mp4";
        }
        if (bytes[0] == 'f' && bytes[1] == 'L' && bytes[2] == 'a' && bytes[3] == 'C') {
            return "audio/flac";
        }
        return "audio/mpeg";
    }

    /** HTML-документ вместо бинарного файла (заглушка «нет доступа» / confirm-страница Google). */
    public static boolean looksLikeHtml(byte[] bytes) {
        if (bytes == null) {
            return true;
        }
        int start = 0;
        while (start < bytes.length && (bytes[start] == ' ' || bytes[start] == '\n'
                || bytes[start] == '\r' || bytes[start] == '\t')) {
            start++;
        }
        String prefix = new String(bytes, start, Math.min(64, bytes.length - start), StandardCharsets.ISO_8859_1)
                .toLowerCase(Locale.ROOT);
        return prefix.startsWith("<!doctype") || prefix.startsWith("<html");
    }
}
