import { API_BASE_URL } from '@/shared/types';

// Функции для аудио-URL: канонизация ссылок Google Диска и построение URL стриминга бэкенда.

const DRIVE_DOWNLOAD_URL = 'https://drive.google.com/uc?export=download&id=';
const AUDIO_STREAM_PATH = '/audio/stream';
// Ключ совпадает с ACCESS_KEY в AuthService/AxiosInstance.
const ACCESS_TOKEN_KEY = 'token:access';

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
 * Канонизация аудио-URL для хранения (tasks.context.url): share/open/uc-ссылка Google Диска
 * подменяется на `uc?export=download&id=<FILE_ID>`. Воспроизведение идёт не по этому URL,
 * а через toAudioStreamUrl. Прочие URL возвращаются без изменений.
 */
export function normalizeAudioUrl(url: string): string {
    const trimmed = url.trim();
    if (!trimmed) return url;
    const fileId = getGoogleDriveFileId(trimmed);
    return fileId ? `${DRIVE_DOWNLOAD_URL}${fileId}` : url;
}

/**
 * URL для <audio>: аудио Google Диска стримится через бэкенд (/audio/stream?fileId=…),
 * прочие URL проходят без изменений. Эндпоинт закрыт аутентификацией, но HTMLMediaElement
 * не умеет слать Authorization — access-токен передаётся query-параметром token.
 */
export function toAudioStreamUrl(url: string): string {
    const trimmed = url.trim();
    if (!trimmed) return url;
    const fileId = getGoogleDriveFileId(trimmed);
    if (!fileId) return url;
    const token = localStorage.getItem(ACCESS_TOKEN_KEY) ?? '';
    return `${API_BASE_URL}${AUDIO_STREAM_PATH}?fileId=${encodeURIComponent(fileId)}&token=${encodeURIComponent(token)}`;
}
