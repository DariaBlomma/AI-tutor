import styles from './AudioPlayer.module.scss';

interface AudioPlayerProps {
    /** URL аудио-записи (tasks.context.url). */
    src: string;
    /** Необязательная подпись над плеером. */
    title?: string;
    className?: string;
}

// Универсальный аудио-плеер (нативный <audio controls>): без доменной логики.
export function AudioPlayer({ src, title, className }: AudioPlayerProps) {
    return (
        <div className={`${styles.wrapper} ${className ?? ''}`}>
            {title && <div className={styles.title}>{title}</div>}
            <audio className={styles.audio} controls preload="metadata" src={src}>
                Ваш браузер не поддерживает аудио.
            </audio>
        </div>
    );
}
