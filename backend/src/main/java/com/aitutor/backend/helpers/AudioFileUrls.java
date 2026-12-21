package com.aitutor.backend.helpers;

import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Канонический URL загруженных аудиофайлов в tasks.context: /audio/files/{publicId} —
 * относительный (без домена и без context-path /api; фронт достраивает его через API_BASE_URL).
 * Имя файла на диске строится только из publicId + whitelist-расширения — пользовательский
 * ввод (original_filename) в путь не попадает.
 */
public final class AudioFileUrls {

    public static final String URL_PREFIX = "/audio/files/";

    private static final Pattern PUBLIC_ID_PATTERN = Pattern.compile(
            "^/audio/files/([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$");

    private AudioFileUrls() {
    }

    /** Серверный ли это URL (загруженный файл), а не внешняя ссылка. */
    public static boolean isServerAudioUrl(String url) {
        return url != null && url.trim().startsWith(URL_PREFIX);
    }

    /** Канонический URL файла. */
    public static String url(UUID publicId) {
        return URL_PREFIX + publicId;
    }

    /** publicId из канонического URL; не серверный URL / битый UUID -> null. */
    public static UUID extractPublicId(String url) {
        if (url == null) {
            return null;
        }
        var matcher = PUBLIC_ID_PATTERN.matcher(url.trim());
        return matcher.matches() ? UUID.fromString(matcher.group(1)) : null;
    }
}
