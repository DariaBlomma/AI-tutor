import { useEffect, useState } from 'react';
import type { AudioUrlCheckStatus } from '@/shared/types';
import { toAudioStreamUrl } from '@/shared/utils';

const CHECK_DEBOUNCE_MS = 600;
const CHECK_TIMEOUT_MS = 10000;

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
        let settled = false;
        let audio: HTMLAudioElement | null = null;
        let watchdog: number| null = null;

        // Безопасное завершение проверки (гарантирует, что статус изменится только 1 раз)
        const settle = (next: AudioUrlCheckStatus) => {
            if (cancelled || settled) return;
            settled = true;
            if (watchdog) window.clearTimeout(watchdog);
            document.removeEventListener('visibilitychange', onVisible);
            setStatus(next);
        };

        // Обработчик возврата на вкладку
        const onVisible = () => {
            if (!document.hidden && !cancelled && !settled && audio) {
                // Если вкладка стала видимой, а проверка еще идет, перезапускаем загрузку и таймаут
                startWatchdog();
                audio.load();
            }
        };

        // Установка таймаута-страховки (всегда только один активный таймаут)
        const startWatchdog = () => {
            if (watchdog) window.clearTimeout(watchdog);
            watchdog = window.setTimeout(() => {
                if (cancelled || settled) return;

                // Если вкладка скрыта, браузер мог приостановить загрузку.
                // Это не ошибка файла, просто ждем возврата пользователя.
                if (document.hidden) return;

                // Иначе это реальный таймаут (сервер не отдает метаданные)
                console.warn(`[useAudioUrlCheck] Timeout проверки URL: ${trimmed}`);
                settle('error');
                if (audio) {
                    audio.removeAttribute('src');
                    audio.load();
                }
            }, CHECK_TIMEOUT_MS);
        };

        document.addEventListener('visibilitychange', onVisible);

        const timer = window.setTimeout(() => {
            if (cancelled) return;

            const el = new Audio();
            el.preload = 'metadata';
            audio = el;

            // Слушатели вешаем ДО присвоения src
            el.addEventListener('loadedmetadata', () => settle('ok'));
            el.addEventListener('error', () => {
                // Логируем реальную причину ошибки медиа-элемента для отладки
                console.error('[useAudioUrlCheck] Media Error:', el.error);
                settle('error');
            });

            el.src = toAudioStreamUrl(trimmed);
            console.log('[useAudioUrlCheck] Итоговый URL для проверки:', el.src);


            // Запускаем единственный таймаут-страховку
            startWatchdog();
        }, CHECK_DEBOUNCE_MS);

        // Функция очистки при размонтировании или смене URL
        return () => {
            cancelled = true;
            window.clearTimeout(timer);
            if (watchdog) window.clearTimeout(watchdog);
            document.removeEventListener('visibilitychange', onVisible);

            if (audio) {
                audio.pause(); // Останавливаем воспроизведение/загрузку
                audio.removeAttribute('src');
                audio.load(); // Сбрасываем внутреннее состояние медиа-элемента
            }
        };
    }, [url]);

    return status;
}