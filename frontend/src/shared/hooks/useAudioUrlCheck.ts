import { useEffect, useState } from 'react';
import type { AudioUrlCheckStatus } from '@/shared/types';
import { toAudioStreamUrl } from '@/shared/utils';

const CHECK_DEBOUNCE_MS = 600;
// Страховка от зависшей проверки: если браузер/сервер не дали событий — фиксируем ошибку,
// а не оставляем форму в «checking» навсегда (блокировка сохранения без объяснений).
const CHECK_TIMEOUT_MS = 10000;

/**
 * Проверка доступности аудио по URL: проба через new Audio() — та же механика, что у <audio>
 * (медиа-элемент не требует CORS). loadedmetadata -> ok (файл грузится и является аудио),
 * error -> error (закрытый доступ / удалён / не аудио). Пустой url -> idle.
 * Для ссылок Google Диска проба идёт через стрим-эндпоинт бэкенда (toAudioStreamUrl).
 * Проверка дебаунсится и ограничена таймаутом; начатая загрузка прерывается при смене
 * url/размонтировании, устаревшие колбэки состояние не пишут.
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
        let watchdog = 0;

        const timer = window.setTimeout(() => {
            const el = new Audio();
            el.preload = 'metadata';
            const settle = (next: AudioUrlCheckStatus) => () => {
                if (cancelled) return;
                window.clearTimeout(watchdog);
                setStatus(next);
            };
            el.addEventListener('loadedmetadata', settle('ok'));
            el.addEventListener('error', settle('error'));
            audio = el;
            el.src = toAudioStreamUrl(trimmed);
            watchdog = window.setTimeout(() => {
                if (cancelled) return;
                el.removeAttribute('src');
                el.load();
                setStatus('error');
            }, CHECK_TIMEOUT_MS);
        }, CHECK_DEBOUNCE_MS);

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
            window.clearTimeout(watchdog);
            if (audio) {
                audio.removeAttribute('src');
                audio.load();
            }
        };
    }, [url]);

    return status;
}
