import { API_BASE_URL } from '@/shared/types';
import { AuthService } from '@/auth/services/AuthService';

// Функции для URL картинок, загруженных на сервер (ImageFileController, /api/image/files/{publicId}).
// <img> не умеет слать Authorization — access-токен передаётся query-параметром token
// (как у аудио, см. JwtAuthenticationFilter).

const SERVER_IMAGE_PUBLIC_ID_PATTERN =
    /^\/image\/files\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

/**
 * publicId картинки, загруженной на сервер, из канонического URL (/image/files/{publicId})
 * либо null — URL с битым id.
 */
export function getServerImagePublicId(rawUrl: string): string | null {
    const match = SERVER_IMAGE_PUBLIC_ID_PATTERN.exec(rawUrl.trim());
    return match ? match[1] : null;
}

/**
 * URL для <img src>: канонический URL задания (/image/files/{publicId}) достраивается
 * до адреса бэкенда с токеном; прочие URL возвращаются без изменений.
 */
export function toImageUrl(url: string): string {
    const trimmed = url.trim();
    if (!trimmed) return url;
    // AuthService — единственный владелец токенов: после обновления через интерцептор
    // вернётся свежий access, а не устаревшая копия.
    const token = encodeURIComponent(AuthService.getAccessToken() ?? '');
    const publicId = getServerImagePublicId(trimmed);
    if (publicId) {
        return `${API_BASE_URL}/image/files/${encodeURIComponent(publicId)}?token=${token}`;
    }
    return url;
}
