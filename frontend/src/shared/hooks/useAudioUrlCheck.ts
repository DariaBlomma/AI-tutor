import { useEffect, useState } from 'react';
import type { AudioUrlCheckStatus } from '@/shared/types';
import { toAudioStreamUrl } from '@/shared/utils';

const CHECK_DEBOUNCE_MS = 600;

/**
 * Проверка доступности аудио по URL: проба через new Audio() — та же механика, что у <audio>
 * (медиа-элемент не требует CORS). loadedmetadata -> ok (файл грузится и является аудио),
 * error -> error (закрытый доступ / удалён / не аудио). Пустой url -> idle.
 * Для ссылок Google Диска проба идёт через стрим-эндпоинт бэкенда (toAudioStreamUrl).
 * Проверка дебаунсится; начатая загрузка прерывается при смене url/размонтировании,
 * устаревшие колбэки состояние не пишут.
 */
export function useAudioUrlCheck(url: string): AudioUrlCheckStatus {
    const [status, setStatus] = useState<AudioUrlCheckStatus>('idle');

    useEffect(() => {
        const trimmed = url.trim();
        if (!trimmed) {
            setStatus('idle');
            return;
        }
        setStatus('checking');

        let cancelled = false;
        let audio: HTMLAudioElement | null = null;

        const timer = window.setTimeout(() => {
            const el = new Audio();
            el.preload = 'metadata';
            el.addEventListener('loadedmetadata', () => {
                if (!cancelled) setStatus('ok');
            });
            el.addEventListener('error', () => {
                if (!cancelled) setStatus('error');
            });
            audio = el;
            el.src = toAudioStreamUrl(trimmed);
        }, CHECK_DEBOUNCE_MS);

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
            if (audio) {
                audio.removeAttribute('src');
                audio.load();
            }
        };
    }, [url]);

    return status;
}
