import { useState } from 'react';

import type { LessonListeningAudioProps } from '@/lesson/types';
import { AudioPlayer } from '@/shared/ui-kit/AudioPlayer/AudioPlayer.tsx';

import styles from './LessonListeningAudio.module.scss';

// Аудио задания Listening и расшифровка аудиозаписи: плеер — универсальный AudioPlayer,
// расшифровка скрыта под кнопкой («Show transcript» / «Hide transcript» — по правилу
// пользователя в английских уроках нет русского UI).
// Скрытие/раскрытие — локальное UI-состояние, доменной логики нет.
export function LessonListeningAudio({ src, transcript }: LessonListeningAudioProps) {
    const [isTranscriptOpen, setTranscriptOpen] = useState(false);

    return (
        <div className={styles.block}>
            <AudioPlayer src={src} className={styles.player} />
            <button
                type="button"
                className={styles.toggle}
                onClick={() => setTranscriptOpen((prev) => !prev)}
            >
                {isTranscriptOpen ? 'Hide transcript' : 'Show transcript'}
            </button>
            {isTranscriptOpen && (
                <div className={styles.transcript}>
                    {transcript.map((paragraph) => (
                        <p key={paragraph} className={styles.paragraph}>
                            {paragraph}
                        </p>
                    ))}
                </div>
            )}
        </div>
    );
}
