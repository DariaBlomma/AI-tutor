/**
 * Запись устного ответа в браузере (useAudioRecorder): состояния, события редьюсера,
 * результат записи и контракт хука. Значения состояний — enum-подобный объект as const.
 */
export const RecorderStatus = {
    /** Запись не начиналась. */
    IDLE: 'idle',
    /** Микрофон запрошен, идёт подготовка — запись начнётся сама, когда она закончится и микрофон готов. */
    PREPARING: 'preparing',
    /** Идёт запись. */
    RECORDING: 'recording',
    /** Запись остановлена, файл готов к отправке. */
    RECORDED: 'recorded',
    /** Доступ к микрофону запрещён в настройках браузера. */
    DENIED: 'denied',
    /** Браузер или окружение не умеет записывать (нет MediaRecorder, нет микрофона, нет HTTPS). */
    UNSUPPORTED: 'unsupported',
    /** Запись сорвалась: звонок, свёрнутая вкладка, отключился микрофон. */
    INTERRUPTED: 'interrupted',
} as const;

export type RecorderStatusValue = (typeof RecorderStatus)[keyof typeof RecorderStatus];

/** Статусы, в которых запись невозможна и пользователю показывается причина. */
export const RECORDER_ERROR_STATUSES = [RecorderStatus.DENIED, RecorderStatus.UNSUPPORTED, RecorderStatus.INTERRUPTED] as const;
export type RecorderErrorStatus = (typeof RECORDER_ERROR_STATUSES)[number];

/** Состояние записи — управляется чистым редьюсером (recorderReducer), побочных эффектов нет. */
export interface RecorderState {
    status: RecorderStatusValue;
    /** Секунды с начала записи (для таймера и австопа). */
    elapsedSeconds: number;
    /** Сколько секунд подготовки осталось; 0 — подготовка закончилась или её не было. */
    prepareSecondsLeft: number;
    /** Браузер выдал микрофон — запись можно начинать. */
    microphoneReady: boolean;
    /** Причина для статусов denied / unsupported / interrupted. */
    error: string | null;
}

export type RecorderEvent =
    | { type: 'START'; prepareSeconds: number }
    | { type: 'PERMISSION_GRANTED' }
    | { type: 'PREPARE_TICK' }
    | { type: 'BEGIN' }
    | { type: 'TICK' }
    | { type: 'STOP' }
    | { type: 'FAILED'; status: RecorderErrorStatus; message: string };

/** Готовая запись: файл и длительность (измерена по времени записи, а не по заголовку файла). */
export interface RecorderOutput {
    blob: Blob;
    durationSeconds: number;
}

export interface UseAudioRecorderParams {
    /** Автостоп на лимите, секунд; null — без лимита. */
    maxSeconds: number | null;
    /** Подготовка с отсчётом, прежде чем запись начнётся сама; 0 — начинать, как только готов микрофон. */
    prepareSeconds?: number;
}

export interface UseAudioRecorderResult {
    state: RecorderState;
    /** Неотправленная запись: идёт запись или уже готова — уход со страницы требует подтверждения. */
    hasUnsaved: boolean;
    /** Готовая запись для отправки; null, пока записи нет. */
    recording: RecorderOutput | null;
    /** URL готовой записи для прослушивания (blob:); null, пока записи нет. */
    recordingUrl: string | null;
    /** Запросить микрофон и запустить отсчёт подготовки: запись начнётся сама. */
    start: () => Promise<void>;
    /** Остановить запись: результат готов к отправке. */
    stop: () => void;
    /** Сорвать идущую запись по внешней причине (например, не звучит аудио задания): результат не собирается. */
    abort: (message: string) => void;
}

/** Окно или iframe, в котором проверяется поддержка записи (тестируемый срез navigator/window). */
export interface RecordingScope {
    isSecureContext?: boolean;
    mediaDevices?: { getUserMedia?: unknown };
    MediaRecorder?: unknown;
}
