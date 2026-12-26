import { RecorderStatus } from '@/shared/types';
import type { RecorderState, RecordingScope } from '@/shared/types';

/** Полный fake RecorderState — идёт запись, прошло 5 секунд. */
export const fakeRecorderState: RecorderState = {
    status: RecorderStatus.RECORDING,
    elapsedSeconds: 5,
    prepareSecondsLeft: 0,
    microphoneReady: true,
    error: null,
};

/** Полное fake RecordingScope — окно браузера с поддержкой записи (MediaRecorder, getUserMedia, HTTPS). */
export const fakeRecordingScope: RecordingScope = {
    MediaRecorder: class MediaRecorderStub {},
    mediaDevices: { getUserMedia: () => Promise.resolve({}) },
    isSecureContext: true,
};
