// Чистые функции записи устного ответа в браузере: выбор формата, имя файла, таймер, проверка
// поддержки, причина сбоя старта, редьюсер состояний и правка длительности webm от MediaRecorder.
// Побочных эффектов нет — браузерное окружение передаётся аргументами, поэтому всё покрыто тестами.
import { RECORDER_ERROR_MESSAGES } from '@/shared/data';
import { RecorderStatus, RECORDER_ERROR_STATUSES } from '@/shared/types';
import type {
    RecordingScope,
    RecorderErrorStatus,
    RecorderEvent,
    RecorderState,
} from '@/shared/types';

/** Форматы записи в порядке предпочтения: Chromium пишет webm/opus, Firefox — ogg/opus. */
const RECORDING_MIME_CANDIDATES: readonly string[] = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
];

/** Расширение файла по MIME записи: бэкенд определяет формат по содержимому, расширение — только для имени. */
const EXTENSION_BY_MIME: Readonly<Record<string, string>> = {
    'audio/webm': 'webm',
    'audio/ogg': 'ogg',
};

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;

// ---------- формат и имя файла ----------

/** Первый формат, который браузер умеет записывать; null — записывать нечем. */
export function pickRecordingMimeType(isSupported: (type: string) => boolean): string | null {
    return RECORDING_MIME_CANDIDATES.find((type) => isSupported(type)) ?? null;
}

/** Расширение файла записи по его MIME (параметр кодека отбрасывается). */
export function recordingFileExtension(mimeType: string): string {
    const baseType = mimeType.split(';')[0].trim().toLowerCase();
    return EXTENSION_BY_MIME[baseType] ?? 'bin';
}

/** Имя файла записи для отправки на сервер. */
export function recordingFileName(mimeType: string): string {
    return `recording.${recordingFileExtension(mimeType)}`;
}

/** Время для таймера записи: m:ss, от часа — h:mm:ss. */
export function formatRecordingTime(seconds: number): string {
    const total = Math.max(0, Math.floor(seconds));
    const hours = Math.floor(total / SECONDS_PER_HOUR);
    const minutes = Math.floor((total % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
    const rest = total % SECONDS_PER_MINUTE;
    const mm = hours > 0 ? String(minutes).padStart(2, '0') : String(minutes);
    return `${hours > 0 ? `${hours}:${mm}` : mm}:${String(rest).padStart(2, '0')}`;
}

// ---------- поддержка и ошибки ----------

/** Может ли окружение записывать звук: MediaRecorder, getUserMedia и защищённый контекст. */
export function isRecordingSupported(scope: RecordingScope): boolean {
    return Boolean(scope.MediaRecorder)
        && typeof scope.mediaDevices?.getUserMedia === 'function'
        && scope.isSecureContext !== false;
}

/** Причина неудачного старта записи по ошибке браузера: статус и текст, который увидит ученик. */
export function describeRecordingStartFailure(
    error: unknown,
    scope: RecordingScope,
): { status: RecorderErrorStatus; message: string } {
    if (!isRecordingSupported(scope)) {
        return scope.isSecureContext === false
            ? { status: RecorderStatus.UNSUPPORTED, message: RECORDER_ERROR_MESSAGES.insecureContext }
            : { status: RecorderStatus.UNSUPPORTED, message: RECORDER_ERROR_MESSAGES.unsupported };
    }
    const name = error instanceof Error ? error.name : '';
    switch (name) {
        case 'NotAllowedError':
        case 'SecurityError':
            return { status: RecorderStatus.DENIED, message: RECORDER_ERROR_MESSAGES.denied };
        case 'NotFoundError':
        case 'OverconstrainedError':
            return { status: RecorderStatus.UNSUPPORTED, message: RECORDER_ERROR_MESSAGES.noMicrophone };
        default:
            return { status: RecorderStatus.UNSUPPORTED, message: RECORDER_ERROR_MESSAGES.unknown };
    }
}

// ---------- редьюсер состояний ----------

export const INITIAL_RECORDER_STATE: RecorderState = {
    status: RecorderStatus.IDLE,
    elapsedSeconds: 0,
    prepareSecondsLeft: 0,
    microphoneReady: false,
    error: null,
};

/**
 * Переход состояния записи по событию; события не по ходу игнорируются (например, TICK после
 * остановки). Подготовка начинается сразу со стартом и идёт независимо от микрофона: запись
 * можно начинать, только когда отсчёт дошёл до нуля и микрофон получен.
 */
export function recorderReducer(state: RecorderState, event: RecorderEvent): RecorderState {
    switch (event.type) {
        case 'START':
            return {
                status: RecorderStatus.PREPARING,
                elapsedSeconds: 0,
                prepareSecondsLeft: Math.max(0, Math.round(event.prepareSeconds)),
                microphoneReady: false,
                error: null,
            };
        case 'PERMISSION_GRANTED':
            return state.status === RecorderStatus.PREPARING ? { ...state, microphoneReady: true } : state;
        case 'PREPARE_TICK':
            return state.status === RecorderStatus.PREPARING
                ? { ...state, prepareSecondsLeft: Math.max(0, state.prepareSecondsLeft - 1) }
                : state;
        case 'BEGIN':
            return state.status === RecorderStatus.PREPARING
                ? { ...state, status: RecorderStatus.RECORDING, elapsedSeconds: 0, prepareSecondsLeft: 0, error: null }
                : state;
        case 'TICK':
            return state.status === RecorderStatus.RECORDING
                ? { ...state, elapsedSeconds: state.elapsedSeconds + 1 }
                : state;
        case 'STOP':
            return state.status === RecorderStatus.RECORDING
                ? { ...state, status: RecorderStatus.RECORDED, prepareSecondsLeft: 0, error: null }
                : state;
        case 'FAILED':
            return {
                status: event.status,
                elapsedSeconds: 0,
                prepareSecondsLeft: 0,
                microphoneReady: false,
                error: event.message,
            };
    }
}

/** Достигнут лимит записи — пора останавливать. */
export function shouldAutoStopRecording(elapsedSeconds: number, maxSeconds: number | null): boolean {
    return maxSeconds !== null && elapsedSeconds >= maxSeconds;
}

/** Статус, в котором запись невозможна или сорвалась (показываем причину из state.error). */
export function isRecorderErrorStatus(status: string): status is RecorderErrorStatus {
    return (RECORDER_ERROR_STATUSES as readonly string[]).includes(status);
}

// ---------- длительность webm ----------

const EBML_ID_HEADER = 0x1a45dfa3;
const EBML_ID_SEGMENT = 0x18538067;
const EBML_ID_INFO = 0x1549a966;
const EBML_ID_TIMECODE_SCALE = 0x2ad7b1;
const EBML_ID_DURATION = 0x4489;
/** Элемент Duration: ID (2 байта) + размер 0x88 (1 байт) + float64 (8 байт). */
const DURATION_ELEMENT_SIZE = 11;
/** TimecodeScale по умолчанию: 1 000 000 наносекунд, то есть единица времени — миллисекунда. */
const DEFAULT_TIMECODE_SCALE = 1_000_000;
const NANOSECONDS_PER_MILLISECOND = 1_000_000;
const MAX_VINT_LENGTH = 8;

interface Vint {
    /** Значение размера; null — размер «неизвестный» (все единицы). */
    value: number | null;
    length: number;
}

interface EbmlId {
    value: number;
    length: number;
}

/** Длина VINT по первому байту: число ведущих нулей + 1; 0 и длины больше 8 не поддерживаются. */
function vintLength(first: number | undefined): number | null {
    if (first === undefined || first === 0) return null;
    let length = 1;
    let mask = 0x80;
    while (length <= MAX_VINT_LENGTH && (first & mask) === 0) {
        mask >>= 1;
        length += 1;
    }
    return length > MAX_VINT_LENGTH ? null : length;
}

function readId(bytes: Uint8Array, offset: number): EbmlId | null {
    const length = vintLength(bytes[offset]);
    if (length === null || offset + length > bytes.length) return null;
    let value = 0;
    for (let i = 0; i < length; i++) value = value * 256 + bytes[offset + i];
    return { value, length };
}

function readVint(bytes: Uint8Array, offset: number): Vint | null {
    const first = bytes[offset];
    const length = vintLength(first);
    if (length === null || offset + length > bytes.length) return null;
    const marker = 0x80 >> (length - 1);
    let value = first & (marker - 1);
    let allOnes = value === marker - 1;
    for (let i = 1; i < length; i++) {
        const byte = bytes[offset + i];
        value = value * 256 + byte;
        if (byte !== 0xff) allOnes = false;
    }
    return { value: allOnes ? null : value, length };
}

/** Запись размера в VINT той же длины; false — значение не помещается без сдвига остальных данных. */
function writeVint(target: Uint8Array, offset: number, length: number, value: number): boolean {
    const maxValue = 2 ** (7 * length) - 2; // все единицы зарезервированы под «неизвестный» размер
    if (value < 0 || value > maxValue) return false;
    let remaining = value;
    for (let i = length - 1; i >= 1; i--) {
        target[offset + i] = remaining % 256;
        remaining = Math.floor(remaining / 256);
    }
    target[offset] = (remaining | (0x80 >> (length - 1))) & 0xff;
    return true;
}

function readUint(bytes: Uint8Array, offset: number, length: number): number | null {
    if (length < 1 || length > 6 || offset + length > bytes.length) return null;
    let value = 0;
    for (let i = 0; i < length; i++) value = value * 256 + bytes[offset + i];
    return value;
}

const FLOAT32_SIZE = 4;
const FLOAT64_SIZE = 8;

/** Пишет float в big-endian (порядок байтов Matroska); false — такой размер float не поддерживается. */
function writeFloat(target: Uint8Array, offset: number, size: number, value: number): boolean {
    const view = new DataView(target.buffer, target.byteOffset, target.byteLength);
    if (size === FLOAT64_SIZE) {
        view.setFloat64(offset, value, false);
        return true;
    }
    if (size === FLOAT32_SIZE) {
        view.setFloat32(offset, value, false);
        return true;
    }
    return false;
}

/**
 * Вставляет длительность в заголовок webm, записанного MediaRecorder: браузер не пишет её, и у
 * плеера нет ни таймлайна, ни перемотки. Если Duration уже есть — перезаписывает. Возвращает новый
 * массив при вставке, тот же — после правки на месте или если структура файла не та (тогда файл
 * уходит как есть).
 */
export function patchWebmDuration(bytes: Uint8Array, durationMs: number): Uint8Array {
    if (!Number.isFinite(durationMs) || durationMs < 0) return bytes;
    let offset = 0;

    const header = readId(bytes, offset);
    if (header?.value !== EBML_ID_HEADER) return bytes;
    offset += header.length;
    const headerSize = readVint(bytes, offset);
    if (!headerSize?.value) return bytes;
    offset += headerSize.length + headerSize.value;

    const segment = readId(bytes, offset);
    if (segment?.value !== EBML_ID_SEGMENT) return bytes;
    const segmentSizeOffset = offset + segment.length;
    const segmentSize = readVint(bytes, segmentSizeOffset);
    if (!segmentSize) return bytes;
    offset = segmentSizeOffset + segmentSize.length;
    const segmentEnd = segmentSize.value === null
        ? bytes.length
        : Math.min(bytes.length, offset + segmentSize.value);

    // Ищем внутри сегмента элемент Info — в нём живёт длительность.
    while (offset < segmentEnd) {
        const id = readId(bytes, offset);
        const sizeOffset = offset + (id?.length ?? 0);
        const size = id ? readVint(bytes, sizeOffset) : null;
        if (!id || !size || size.value === null) return bytes;
        const dataOffset = sizeOffset + size.length;
        if (id.value !== EBML_ID_INFO) {
            offset = dataOffset + size.value;
            continue;
        }

        let cursor = dataOffset;
        const infoEnd = Math.min(dataOffset + size.value, segmentEnd);
        let durationAt = -1;
        let durationSize = 0;
        // Duration по спецификации стоит после TimecodeScale — вставляем сразу за ним.
        let insertAt = dataOffset;
        let timecodeScale = DEFAULT_TIMECODE_SCALE;
        while (cursor < infoEnd) {
            const childId = readId(bytes, cursor);
            const childSizeOffset = cursor + (childId?.length ?? 0);
            const childSize = childId ? readVint(bytes, childSizeOffset) : null;
            if (!childId || !childSize || childSize.value === null) return bytes;
            const childData = childSizeOffset + childSize.length;
            if (childId.value === EBML_ID_DURATION) {
                durationAt = childData;
                durationSize = childSize.value;
                break;
            }
            if (childId.value === EBML_ID_TIMECODE_SCALE) {
                timecodeScale = readUint(bytes, childData, childSize.value) ?? DEFAULT_TIMECODE_SCALE;
                insertAt = childData + childSize.value;
            }
            cursor = childData + childSize.value;
        }

        const durationUnits = (durationMs * NANOSECONDS_PER_MILLISECOND) / timecodeScale;
        if (durationAt !== -1) {
            // Уже есть Duration — перезаписываем на месте, размер элемента не меняется.
            writeFloat(bytes, durationAt, durationSize, durationUnits);
            return bytes;
        }

        const result = new Uint8Array(bytes.length + DURATION_ELEMENT_SIZE);
        result.set(bytes.subarray(0, insertAt), 0);
        result[insertAt] = 0x44;
        result[insertAt + 1] = 0x89;
        result[insertAt + 2] = 0x88;
        writeFloat(result, insertAt + 3, FLOAT64_SIZE, durationUnits);
        result.set(bytes.subarray(insertAt), insertAt + DURATION_ELEMENT_SIZE);

        // Размер Info растёт на вставленный элемент; сегмент — только если его размер известен.
        if (!writeVint(result, sizeOffset, size.length, size.value + DURATION_ELEMENT_SIZE)) return bytes;
        if (segmentSize.value !== null
            && !writeVint(result, segmentSizeOffset, segmentSize.length, segmentSize.value + DURATION_ELEMENT_SIZE)) {
            return bytes;
        }
        return result;
    }
    return bytes;
}
