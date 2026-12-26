import { useMemo, useState } from 'react';
import { toAudioStreamUrl } from '@/shared/utils';
import type { AudioPlayerProps } from './types';
import styles from './AudioPlayer.module.scss';

// Универсальный аудио-плеер (нативный <audio>): без доменной логики.
// Ссылки Google Диска разрешаются в стрим-эндпоинт бэкенда (toAudioStreamUrl).
export function AudioPlayer({ src, title, className, audioRef, controls = true }: AudioPlayerProps) {
    const resolvedSrc = useMemo(() => toAudioStreamUrl(src), [src]);
    // Ошибка привязана к URL, на котором случилась: смена src сбрасывает её без эффекта.
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const failed = failedSrc === resolvedSrc;

    return (
        <div className={`${styles.wrapper} ${className ?? ''}`}>
            {title && <div className={styles.title}>{title}</div>}
            <audio
                ref={audioRef}
                className={controls ? styles.audio : styles.audioHidden}
                controls={controls}
                preload="metadata"
                src={resolvedSrc}
                onError={() => setFailedSrc(resolvedSrc)}
            >
                Ваш браузер не поддерживает аудио.
            </audio>
            {failed && <div className={styles.error}>Не удалось загрузить аудио. Проверьте ссылку и доступность файла.</div>}
        </div>
    );
}
