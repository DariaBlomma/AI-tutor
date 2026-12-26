import { formatRecordingTime, recordingFileName } from '@/shared/utils';
import type { RecorderOutput } from '@/shared/types';
import type { RecordingFlow } from '@/task/types';

/** Время выполнения работы для строки прогресса: «5 мин 12 с». */
export function formatElapsed(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m} мин ${s} с`;
}

/** Тело запроса submit-for-review с записью устного ответа: файл и его длительность в секундах. */
export function buildRecordingFormData(recording: RecorderOutput): FormData {
    const data = new FormData();
    data.append('file', recording.blob, recordingFileName(recording.blob.type));
    data.append('durationSeconds', String(recording.durationSeconds));
    return data;
}

/** Подсказка о том, как пройдёт запись в этом режиме. */
export function describeRecordingFlow(flow: RecordingFlow): string {
    if (!flow.isExam) {
        return `Запись делается один раз — перезаписать ответ нельзя. Лимит ${formatRecordingTime(flow.maxSeconds)}: запись остановится сама.`;
    }

    const when = flow.prepareSeconds > 0;
    const start = flow.endsWithTaskAudio
        ? (when ? 'После отсчёта начнутся аудио интервьюера и запись.' : 'Сразу начнутся аудио интервьюера и запись.')
        : (when ? 'Когда отсчёт закончится, запись начнётся сама.' : 'Запись начнётся сразу.');
    const end = flow.endsWithTaskAudio
        ? 'Остановить досрочно нельзя: запись закончится вместе с аудио.'
        : `Запись остановится сама через ${formatRecordingTime(flow.maxSeconds)} — или раньше, по кнопке «Завершить ответ».`;

    return `${start} ${end} Готовая запись сразу уйдёт на проверку, перезаписать ответ нельзя.`;
}
