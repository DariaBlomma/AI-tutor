import type { RefObject } from 'react';

export interface AudioPlayerProps {
    /** URL аудио: серверный (/audio/files/{id}), ссылка Google Диска или blob: — см. toAudioStreamUrl. */
    src: string;
    /** Необязательная подпись над плеером. */
    title?: string;
    className?: string;
    /** Ссылка на <audio> для программного управления (автозапуск записи интервью). */
    audioRef?: RefObject<HTMLAudioElement>;
    /** Показывать штатную панель плеера; false — элемент скрыт, звук запускается только программно (контрольная работа). */
    controls?: boolean;
}
