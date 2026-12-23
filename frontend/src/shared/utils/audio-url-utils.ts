import { API_BASE_URL } from '@/shared/types';
import { AuthService } from '@/auth/services/AuthService';

// Функции для аудио-URL: канонизация ссылок Google Диска и построение URL стриминга бэкенда.

const DRIVE_DOWNLOAD_URL = 'https://drive.google.com/uc?export=download&id=';
const AUDIO_STREAM_PATH = '/audio/stream';
// Загруженные на сервер файлы: AudioFileController, /api/audio/files/{publicId}.
const AUDIO_FILES_PATH = '/audio/files';
const SERVER_AUDIO_PUBLIC_ID_PATTERN =
    /^\/audio\/files\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

/**
 * publicId файла, загруженного на сервер, из канонического URL (/audio/files/{publicId})
 * либо null — внешняя ссылка или URL с битым id.
 */
export function getServerAudioPublicId(rawUrl: string): string | null {
    const match = SERVER_AUDIO_PUBLIC_ID_PATTERN.exec(rawUrl.trim());
    return match ? match[1] : null;
}

/** Аудио загружено на сервер (tasks.context.audioUrl = /audio/files/{publicId}), а не внешняя ссылка. */
export function isServerAudioUrl(rawUrl: string): boolean {
    return rawUrl.trim().startsWith(`${AUDIO_FILES_PATH}/`);
}

/**
 * File id из форм ссылок Google Диска (file/d/<ID>, open?id=, uc?id=) или null.
 * ID нужен стрим-эндпоинту бэкенда (/audio/stream?fileId=…): прямые ссылки Google
 * не воспроизводятся в <audio> из-за Content-Disposition: attachment.
 */
export function getGoogleDriveFileId(rawUrl: string): string | null {
    let parsed: URL;
    try {
        parsed = new URL(rawUrl);
    } catch {
        return null;
    }
    if (parsed.hostname !== 'drive.google.com') return null;

    const fileMatch = parsed.pathname.match(/^\/file\/d\/([A-Za-z0-9_-]+)/);
    if (fileMatch) return fileMatch[1];

    if (parsed.pathname === '/open' || parsed.pathname === '/uc') {
        return parsed.searchParams.get('id');
    }
    return null;
}

/**
 * Канонизация аудио-URL для хранения (tasks.context.audioUrl): share/open/uc-ссылка Google Диска
 * подменяется на `uc?export=download&id=<FILE_ID>`. Воспроизведение идёт не по этому URL,
 * а через toAudioStreamUrl. Файл, загруженный на сервер (/audio/files/{publicId}), и прочие URL
 * возвращаются без изменений.
 */
export function normalizeAudioUrl(url: string): string {
    const trimmed = url.trim();
    if (!trimmed) return url;
    const fileId = getGoogleDriveFileId(trimmed);
    return fileId ? `${DRIVE_DOWNLOAD_URL}${fileId}` : url;
}

/**
 * URL для <audio>: аудио Google Диска стримится через бэкенд (/audio/stream?fileId=…),
 * загруженный на сервер файл — напрямую (/audio/files/{publicId}), прочие URL проходят
 * без изменений. Эндпоинты закрыты аутентификацией, но HTMLMediaElement не умеет слать
 * Authorization — access-токен передаётся query-параметром token.
 */
export function toAudioStreamUrl(url: string): string {
    const trimmed = url.trim();
    if (!trimmed) return url;
    // AuthService — единственный владелец токенов: после обновления через интерцептор
    // вернётся свежий access, а не устаревшая копия.
    const token = encodeURIComponent(AuthService.getAccessToken() ?? '');
    const publicId = getServerAudioPublicId(trimmed);
    if (publicId) {
        return `${API_BASE_URL}${AUDIO_FILES_PATH}/${encodeURIComponent(publicId)}?token=${token}`;
    }
    const fileId = getGoogleDriveFileId(trimmed);
    if (!fileId) return url;
    return `${API_BASE_URL}${AUDIO_STREAM_PATH}?fileId=${encodeURIComponent(fileId)}&token=${token}`;
}
