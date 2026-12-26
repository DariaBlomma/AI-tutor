import {
    INITIAL_RECORDER_STATE,
    describeRecordingStartFailure,
    formatRecordingTime,
    isRecorderErrorStatus,
    isRecordingSupported,
    patchWebmDuration,
    pickRecordingMimeType,
    recorderReducer,
    recordingFileExtension,
    recordingFileName,
    shouldAutoStopRecording,
} from '@/shared/utils/audio-recorder.ts';
import { RecorderStatus, RECORDER_ERROR_STATUSES } from '@/shared/types';
import { RECORDER_ERROR_MESSAGES } from '@/shared/data';
import { fakeRecordingScope, fakeRecorderState } from '@/__tests__/fakeData';

const supported = (...types: string[]) => (type: string) => types.includes(type);

const errorNamed = (name: string) => Object.assign(new Error('browser failure'), { name });

describe('pickRecordingMimeType', () => {
    it('prefers webm with opus (Chromium)', () => {
        expect(pickRecordingMimeType(supported('audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus')))
            .toStrictEqual('audio/webm;codecs=opus');
    });

    it('falls back to plain webm when the codec string is not recognized', () => {
        expect(pickRecordingMimeType(supported('audio/webm', 'audio/ogg;codecs=opus'))).toStrictEqual('audio/webm');
    });

    it('falls back to ogg with opus (Firefox)', () => {
        expect(pickRecordingMimeType(supported('audio/ogg;codecs=opus'))).toStrictEqual('audio/ogg;codecs=opus');
    });

    it('returns null when the browser cannot record any format', () => {
        expect(pickRecordingMimeType(() => false)).toStrictEqual(null);
    });
});

describe('recordingFileExtension', () => {
    it('derives the extension from the mime type without codec parameters', () => {
        expect(recordingFileExtension('audio/webm;codecs=opus')).toStrictEqual('webm');
        expect(recordingFileExtension('audio/webm')).toStrictEqual('webm');
        expect(recordingFileExtension('audio/ogg;codecs=opus')).toStrictEqual('ogg');
    });

    it('is case-insensitive to the mime type', () => {
        expect(recordingFileExtension('AUDIO/WEBM;codecs=opus')).toStrictEqual('webm');
    });

    it('uses bin for unknown formats', () => {
        expect(recordingFileExtension('audio/mp4')).toStrictEqual('bin');
        expect(recordingFileExtension('')).toStrictEqual('bin');
    });
});

describe('recordingFileName', () => {
    it('names the file by its format', () => {
        expect(recordingFileName('audio/webm;codecs=opus')).toStrictEqual('recording.webm');
        expect(recordingFileName('audio/ogg;codecs=opus')).toStrictEqual('recording.ogg');
    });
});

describe('formatRecordingTime', () => {
    it('formats minutes and seconds', () => {
        expect(formatRecordingTime(0)).toStrictEqual('0:00');
        expect(formatRecordingTime(59)).toStrictEqual('0:59');
        expect(formatRecordingTime(60)).toStrictEqual('1:00');
        expect(formatRecordingTime(125)).toStrictEqual('2:05');
        expect(formatRecordingTime(300)).toStrictEqual('5:00');
    });

    it('switches to hours from one hour', () => {
        expect(formatRecordingTime(3600)).toStrictEqual('1:00:00');
        expect(formatRecordingTime(3661)).toStrictEqual('1:01:01');
    });

    it('floors fractions and clamps negatives to zero', () => {
        expect(formatRecordingTime(12.7)).toStrictEqual('0:12');
        expect(formatRecordingTime(-5)).toStrictEqual('0:00');
    });
});

describe('isRecordingSupported', () => {
    it('is true for a browser with MediaRecorder, getUserMedia and a secure context', () => {
        expect(isRecordingSupported(fakeRecordingScope)).toStrictEqual(true);
    });

    it('is false without MediaRecorder', () => {
        expect(isRecordingSupported({ ...fakeRecordingScope, MediaRecorder: undefined })).toStrictEqual(false);
    });

    it('is false without getUserMedia', () => {
        expect(isRecordingSupported({ ...fakeRecordingScope, mediaDevices: undefined })).toStrictEqual(false);
    });

    it('is false on an insecure context (plain HTTP)', () => {
        expect(isRecordingSupported({ ...fakeRecordingScope, isSecureContext: false })).toStrictEqual(false);
    });
});

describe('describeRecordingStartFailure', () => {
    it('reports an insecure context before anything else', () => {
        const scope = { ...fakeRecordingScope, isSecureContext: false };
        expect(describeRecordingStartFailure(null, scope)).toStrictEqual({
            status: RecorderStatus.UNSUPPORTED,
            message: RECORDER_ERROR_MESSAGES.insecureContext,
        });
    });

    it('reports an unsupported browser when MediaRecorder is missing', () => {
        const scope = { ...fakeRecordingScope, MediaRecorder: undefined };
        expect(describeRecordingStartFailure(null, scope)).toStrictEqual({
            status: RecorderStatus.UNSUPPORTED,
            message: RECORDER_ERROR_MESSAGES.unsupported,
        });
    });

    it('maps a permission denial to the denied status', () => {
        expect(describeRecordingStartFailure(errorNamed('NotAllowedError'), fakeRecordingScope)).toStrictEqual({
            status: RecorderStatus.DENIED,
            message: RECORDER_ERROR_MESSAGES.denied,
        });
        expect(describeRecordingStartFailure(errorNamed('SecurityError'), fakeRecordingScope).status)
            .toStrictEqual(RecorderStatus.DENIED);
    });

    it('maps a missing microphone to the unsupported status', () => {
        expect(describeRecordingStartFailure(errorNamed('NotFoundError'), fakeRecordingScope)).toStrictEqual({
            status: RecorderStatus.UNSUPPORTED,
            message: RECORDER_ERROR_MESSAGES.noMicrophone,
        });
        expect(describeRecordingStartFailure(errorNamed('OverconstrainedError'), fakeRecordingScope).message)
            .toStrictEqual(RECORDER_ERROR_MESSAGES.noMicrophone);
    });

    it('maps unknown errors to a generic failure', () => {
        expect(describeRecordingStartFailure(new Error('boom'), fakeRecordingScope)).toStrictEqual({
            status: RecorderStatus.UNSUPPORTED,
            message: RECORDER_ERROR_MESSAGES.unknown,
        });
        expect(describeRecordingStartFailure('not an error', fakeRecordingScope)).toStrictEqual({
            status: RecorderStatus.UNSUPPORTED,
            message: RECORDER_ERROR_MESSAGES.unknown,
        });
    });
});

describe('recorderReducer', () => {
    const start = (seconds: number) => recorderReducer(INITIAL_RECORDER_STATE, { type: 'START', prepareSeconds: seconds });
    const granted = (seconds: number) => recorderReducer(start(seconds), { type: 'PERMISSION_GRANTED' });

    it('starts the preparation immediately, before the microphone is granted', () => {
        expect(start(90)).toStrictEqual({
            status: RecorderStatus.PREPARING,
            elapsedSeconds: 0,
            prepareSecondsLeft: 90,
            microphoneReady: false,
            error: null,
        });
    });

    it('marks the microphone ready without touching the countdown', () => {
        expect(granted(90)).toStrictEqual({ ...start(90), microphoneReady: true });
    });

    it('rounds and clamps a negative preparation to zero', () => {
        expect(start(-5).prepareSecondsLeft).toStrictEqual(0);
        expect(start(1.4).prepareSecondsLeft).toStrictEqual(1);
    });

    it('counts the preparation down without going below zero', () => {
        const afterTick = recorderReducer(granted(2), { type: 'PREPARE_TICK' });
        expect(afterTick).toStrictEqual({ ...granted(2), prepareSecondsLeft: 1 });
        const zero = recorderReducer(recorderReducer(afterTick, { type: 'PREPARE_TICK' }), { type: 'PREPARE_TICK' });
        expect(zero.prepareSecondsLeft).toStrictEqual(0);
        expect(zero.status).toStrictEqual(RecorderStatus.PREPARING);
    });

    it('ignores a preparation tick outside the preparation', () => {
        expect(recorderReducer(INITIAL_RECORDER_STATE, { type: 'PREPARE_TICK' })).toStrictEqual(INITIAL_RECORDER_STATE);
        expect(recorderReducer(fakeRecorderState, { type: 'PREPARE_TICK' })).toStrictEqual(fakeRecorderState);
    });

    it('begins the recording only from the preparation, with zeroed timers', () => {
        expect(recorderReducer(granted(90), { type: 'BEGIN' })).toStrictEqual({
            status: RecorderStatus.RECORDING,
            elapsedSeconds: 0,
            prepareSecondsLeft: 0,
            microphoneReady: true,
            error: null,
        });
        expect(recorderReducer(INITIAL_RECORDER_STATE, { type: 'BEGIN' })).toStrictEqual(INITIAL_RECORDER_STATE);
    });

    it('grants permission only during the preparation', () => {
        // A late permission for a recording that is already running does not change its state.
        expect(recorderReducer(fakeRecorderState, { type: 'PERMISSION_GRANTED' })).toStrictEqual(fakeRecorderState);
    });

    it('counts seconds only while recording', () => {
        expect(recorderReducer(fakeRecorderState, { type: 'TICK' })).toStrictEqual({
            ...fakeRecorderState,
            elapsedSeconds: 6,
        });
        expect(recorderReducer(INITIAL_RECORDER_STATE, { type: 'TICK' })).toStrictEqual(INITIAL_RECORDER_STATE);
    });

    it('stops keeping the elapsed seconds', () => {
        expect(recorderReducer(fakeRecorderState, { type: 'STOP' })).toStrictEqual({
            ...fakeRecorderState,
            status: RecorderStatus.RECORDED,
        });
    });

    it('ignores a stop when nothing is recorded', () => {
        expect(recorderReducer(INITIAL_RECORDER_STATE, { type: 'STOP' })).toStrictEqual(INITIAL_RECORDER_STATE);
    });

    it('fails with the status and the reason, dropping the timers', () => {
        expect(recorderReducer(granted(90), { type: 'FAILED', status: RecorderStatus.DENIED, message: 'no access' }))
            .toStrictEqual({
                status: RecorderStatus.DENIED,
                elapsedSeconds: 0,
                prepareSecondsLeft: 0,
                microphoneReady: false,
                error: 'no access',
            });
    });

    it('restarts the preparation from scratch after a failure', () => {
        const denied = recorderReducer(granted(90), {
            type: 'FAILED',
            status: RecorderStatus.DENIED,
            message: 'no access',
        });
        expect(recorderReducer(denied, { type: 'START', prepareSeconds: 90 })).toStrictEqual(start(90));
    });
});

describe('shouldAutoStopRecording', () => {
    it('stops exactly at the limit and after it', () => {
        expect(shouldAutoStopRecording(4, 5)).toStrictEqual(false);
        expect(shouldAutoStopRecording(5, 5)).toStrictEqual(true);
        expect(shouldAutoStopRecording(10, 5)).toStrictEqual(true);
    });

    it('never stops without a limit', () => {
        expect(shouldAutoStopRecording(100, null)).toStrictEqual(false);
    });
});

describe('isRecorderErrorStatus', () => {
    it('is true for every failure status', () => {
        for (const status of RECORDER_ERROR_STATUSES) {
            expect(isRecorderErrorStatus(status)).toStrictEqual(true);
        }
    });

    it('is false for the working statuses', () => {
        expect(isRecorderErrorStatus(RecorderStatus.IDLE)).toStrictEqual(false);
        expect(isRecorderErrorStatus(RecorderStatus.PREPARING)).toStrictEqual(false);
        expect(isRecorderErrorStatus(RecorderStatus.RECORDING)).toStrictEqual(false);
        expect(isRecorderErrorStatus(RecorderStatus.RECORDED)).toStrictEqual(false);
    });
});

// ---------- webm ----------

const EBML_HEADER_ID = [0x1a, 0x45, 0xdf, 0xa3];
const SEGMENT_ID = [0x18, 0x53, 0x80, 0x67];
const VOID_ID = [0xec];
const INFO_ID = [0x15, 0x49, 0xa9, 0x66];
const TIMECODE_SCALE_ID = [0x2a, 0xd7, 0xb1];
const DURATION_ID = [0x44, 0x89];
const MUXING_APP_ID = [0x44, 0x87];
const TRACKS_ID = [0x16, 0x54, 0xae, 0x6b];
const TRACK_ENTRY_ID = [0xae];
/** Размер «неизвестен» — все единицы; так пишет сегмент MediaRecorder. */
const UNKNOWN_SIZE = [0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff];

/** Элемент Matroska с однобайтовым размером (полезная нагрузка короче 127 байт). */
function element(id: number[], payload: number[]): number[] {
    return [...id, 0x80 | payload.length, ...payload];
}

function floatBytes(value: number, size: 4 | 8): number[] {
    const view = new DataView(new ArrayBuffer(size));
    if (size === 8) view.setFloat64(0, value, false);
    else view.setFloat32(0, value, false);
    return Array.from(new Uint8Array(view.buffer));
}

interface WebmOptions {
    /** Duration уже записан в Info (MediaRecorder его не пишет). */
    durationBytes?: number[];
    /** TimecodeScale, наносекунд на единицу времени; по умолчанию 1 000 000 — единица равна миллисекунде. */
    timecodeScale?: number[];
    /** Размер сегмента известен (у MediaRecorder — «неизвестный»). */
    knownSegmentSize?: boolean;
    /** Размер Info «неизвестен» — структура, которую править нельзя. */
    unknownInfoSize?: boolean;
}

function buildWebm({ durationBytes, timecodeScale = [0x0f, 0x42, 0x40], knownSegmentSize = false, unknownInfoSize = false }: WebmOptions = {}): Uint8Array {
    const infoPayload = [
        ...element(TIMECODE_SCALE_ID, timecodeScale),
        ...(durationBytes ? [...DURATION_ID, 0x80 | durationBytes.length, ...durationBytes] : []),
        ...element(MUXING_APP_ID, [0x01]),
    ];
    // Void перед Info — как в реальных файлах: парсер должен пропускать чужие элементы.
    const payload = [
        ...element(VOID_ID, [0x00, 0x00]),
        ...INFO_ID,
        unknownInfoSize ? 0xff : 0x80 | infoPayload.length,
        ...infoPayload,
        ...element(TRACKS_ID, element(TRACK_ENTRY_ID, [0x01])),
    ];
    const segmentSize = knownSegmentSize ? [0x80 | payload.length] : UNKNOWN_SIZE;
    return new Uint8Array([
        ...element(EBML_HEADER_ID, element([0x42, 0x82], [0x77, 0x65, 0x62, 0x6d])),
        ...SEGMENT_ID,
        ...segmentSize,
        ...payload,
    ]);
}

const toNumbers = (bytes: Uint8Array): number[] => Array.from(bytes);

function readDuration(bytes: Uint8Array, floatSize: 4 | 8 = 8): number | null {
    const index = bytes.findIndex((byte, i) => byte === DURATION_ID[0] && bytes[i + 1] === DURATION_ID[1]);
    if (index === -1) return null;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const offset = index + DURATION_ID.length + 1;
    return floatSize === 8 ? view.getFloat64(offset, false) : view.getFloat32(offset, false);
}

describe('patchWebmDuration', () => {
    it('inserts the Duration element after TimecodeScale (MediaRecorder file)', () => {
        const webm = buildWebm();
        const patched = patchWebmDuration(webm, 15000);
        expect(patched).not.toBe(webm);
        expect(toNumbers(patched)).toStrictEqual(toNumbers(buildWebm({ durationBytes: floatBytes(15000, 8) })));
        expect(readDuration(patched)).toStrictEqual(15000);
    });

    it('grows the known segment size together with the Info size', () => {
        const webm = buildWebm({ knownSegmentSize: true });
        const patched = patchWebmDuration(webm, 15000);
        expect(toNumbers(patched)).toStrictEqual(
            toNumbers(buildWebm({ durationBytes: floatBytes(15000, 8), knownSegmentSize: true })),
        );
    });

    it('rewrites an existing Duration in place without changing the file length', () => {
        const webm = buildWebm({ durationBytes: floatBytes(0, 8), knownSegmentSize: true });
        const patched = patchWebmDuration(webm, 42000);
        expect(patched).toBe(webm);
        expect(readDuration(patched)).toStrictEqual(42000);
    });

    it('keeps the float size of an existing 4-byte Duration', () => {
        const webm = buildWebm({ durationBytes: floatBytes(0, 4) });
        const patched = patchWebmDuration(webm, 42000);
        expect(patched).toBe(webm);
        expect(readDuration(patched, 4)).toStrictEqual(42000);
    });

    it('converts milliseconds to the units of the file TimecodeScale', () => {
        // 2 000 000 нс на единицу: 15 000 мс — это 7 500 единиц.
        const patched = patchWebmDuration(buildWebm({ timecodeScale: [0x1e, 0x84, 0x80] }), 15000);
        expect(readDuration(patched)).toStrictEqual(7500);
    });

    it('returns the same array when the file is not webm', () => {
        const notWebm = new Uint8Array([0x4f, 0x67, 0x67, 0x53, 0x00, 0x02]);
        expect(patchWebmDuration(notWebm, 15000)).toBe(notWebm);
        expect(patchWebmDuration(new Uint8Array(), 15000)).toStrictEqual(new Uint8Array());
    });

    it('returns the same array when the Info size is unknown', () => {
        const webm = buildWebm({ unknownInfoSize: true });
        expect(patchWebmDuration(webm, 15000)).toBe(webm);
    });

    it('returns the same array for an invalid duration', () => {
        const webm = buildWebm();
        expect(patchWebmDuration(webm, Number.NaN)).toBe(webm);
        expect(patchWebmDuration(webm, -1)).toBe(webm);
    });

    it('does not modify the original file when inserting', () => {
        const webm = buildWebm();
        const original = toNumbers(webm);
        patchWebmDuration(webm, 15000);
        expect(toNumbers(webm)).toStrictEqual(original);
    });
});
