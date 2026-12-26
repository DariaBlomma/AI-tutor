import type { RefObject } from 'react';

export interface TaskListeningMaterialProps {
    audioUrl: string;
    title?: string;
    /** Ссылка на <audio> для программного управления (старт вместе с записью ответа ученика). */
    audioRef?: RefObject<HTMLAudioElement>;
    /** false — плеер без панели управления, звук запускается только программно (контрольная работа). */
    controls?: boolean;
}
