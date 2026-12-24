package com.aitutor.backend.helpers;

import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Канонический URL загруженных картинок в tasks.context.imageUrls: /image/files/{publicId} —
 * относительный (без домена и без context-path /api; фронт достраивает его через API_BASE_URL).
 * Имя файла на диске строится только из publicId + whitelist-расширения — пользовательский
 * ввод (original_filename) в путь не попадает. Зеркалит AudioFileUrls.
 */
public final class ImageFileUrls {

    public static final String URL_PREFIX = "/image/files/";

    private static final Pattern PUBLIC_ID_PATTERN = Pattern.compile(
            "^/image/files/([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$");

    private ImageFileUrls() {
    }

    /** Серверный ли это URL (загруженный файл), а не внешняя ссылка. */
    public static boolean isServerImageUrl(String url) {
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
