import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { RECORDER_ERROR_MESSAGES } from '@/shared/data';
import { RecorderStatus } from '@/shared/types';
import type { RecorderOutput, UseAudioRecorderParams, UseAudioRecorderResult } from '@/shared/types';
import {
    INITIAL_RECORDER_STATE,
    describeRecordingStartFailure,
    isRecordingSupported,
    patchWebmDuration,
    pickRecordingMimeType,
    recorderReducer,
    recordingFileExtension,
    shouldAutoStopRecording,
} from '@/shared/utils';

const AUDIO_CONSTRAINTS: MediaTrackConstraints = {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
    channelCount: 1,
};
// Голос в моно: 64 кбит/с хватает с запасом, минута записи — около 0,5 МБ.
const AUDIO_BITS_PER_SECOND = 64_000;
const TICK_MS = 1000;
const MILLISECONDS_PER_SECOND = 1000;
const MIN_DURATION_SECONDS = 1;

function stopStream(stream: MediaStream | null): void {
    stream?.getTracks().forEach((track) => track.stop());
}

/**
 * Запись устного ответа с микрофона (MediaRecorder): запрос доступа, подготовка с отсчётом,
 * автозапуск, секундомер, австоп на лимите, запрет засыпания экрана и сборка готового файла.
 * Состояние ведёт чистый редьюсер (recorderReducer); здесь только работа с браузером.
 * Перезаписи нет: новая запись возможна только после сбоя предыдущей.
 */
export function useAudioRecorder({ maxSeconds, prepareSeconds = 0 }: UseAudioRecorderParams): UseAudioRecorderResult {
    const [state, dispatch] = useReducer(recorderReducer, INITIAL_RECORDER_STATE);
    const [output, setOutput] = useState<RecorderOutput | null>(null);
    const [recordingUrl, setRecordingUrl] = useState<string | null>(null);

    const recorderRef = useRef<MediaRecorder | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const chunksRef = useRef<Blob[]>([]);
    const mimeTypeRef = useRef('');
    const timerRef = useRef<number | null>(null);
    const wakeLockRef = useRef<WakeLockSentinel | null>(null);
    const startedAtRef = useRef(0);
    // Останов по кнопке или на лимите — ожидаемый; обрыв трека без него означает сбой записи.
    const expectedStopRef = useRef(false);
    // Причина сбоя извне (abort): если задана, заменяет общий текст об обрыве записи.
    const abortMessageRef = useRef<string | null>(null);
    // Идущий запрос микрофона: повторный старт, пока он не закончился, микрофон второй раз не спрашивает.
    const microphoneRequestRef = useRef<Promise<void> | null>(null);
    const mountedRef = useRef(true);

    const releaseResources = useCallback(() => {
        if (timerRef.current !== null) {
            window.clearInterval(timerRef.current);
            timerRef.current = null;
        }
        stopStream(streamRef.current);
        streamRef.current = null;
        void wakeLockRef.current?.release().catch(() => undefined);
        wakeLockRef.current = null;
    }, []);

    const finishRecording = useCallback(async () => {
        const durationSeconds = Math.max(
            MIN_DURATION_SECONDS,
            Math.round((Date.now() - startedAtRef.current) / MILLISECONDS_PER_SECOND),
        );
        const interrupted = !expectedStopRef.current;
        expectedStopRef.current = false;
        releaseResources();
        if (interrupted) {
            dispatch({
                type: 'FAILED',
                status: RecorderStatus.INTERRUPTED,
                message: abortMessageRef.current ?? RECORDER_ERROR_MESSAGES.interrupted,
            });
            return;
        }

        const mimeType = mimeTypeRef.current;
        let blob = new Blob(chunksRef.current, { type: mimeType });
        if (recordingFileExtension(mimeType) === 'webm') {
            // webm от MediaRecorder без длительности: у плеера нет ни таймлайна, ни перемотки.
            try {
                const source = new Uint8Array(await blob.arrayBuffer());
                const patched = patchWebmDuration(source, durationSeconds * MILLISECONDS_PER_SECOND);
                if (patched !== source) {
                    blob = new Blob([patched], { type: mimeType });
                }
            } catch {
                // Файл уходит как есть — провайдеру и плееру хватает и такой записи.
            }
        }
        dispatch({ type: 'STOP' });
        setOutput({ blob, durationSeconds });
    }, [releaseResources]);

    // Размонтирование: глушим микрофон и таймер, результат нам уже не нужен.
    useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
            const recorder = recorderRef.current;
            if (recorder) {
                recorder.onstop = null;
                recorder.onerror = null;
                if (recorder.state !== 'inactive') {
                    recorder.stop();
                }
            }
            releaseResources();
        };
    }, [releaseResources]);

    // URL для прослушивания готовой записи; старый освобождаем, чтобы не копить blob-ссылки.
    useEffect(() => {
        if (!output) {
            setRecordingUrl(null);
            return undefined;
        }
        const url = URL.createObjectURL(output.blob);
        setRecordingUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [output]);

    const stop = useCallback(() => {
        const recorder = recorderRef.current;
        if (recorder && recorder.state !== 'inactive') {
            expectedStopRef.current = true;
            recorder.stop();
        }
    }, []);

    // Достигнут лимит — запись останавливается сама.
    useEffect(() => {
        if (state.status === RecorderStatus.RECORDING && shouldAutoStopRecording(state.elapsedSeconds, maxSeconds)) {
            stop();
        }
    }, [state.status, state.elapsedSeconds, maxSeconds, stop]);

    const beginRecording = useCallback(() => {
        const recorder = recorderRef.current;
        if (!recorder) return;
        if (recorder.state !== 'inactive') return;
        try {
            recorder.start();
        } catch {
            releaseResources();
            dispatch({ type: 'FAILED', status: RecorderStatus.INTERRUPTED, message: RECORDER_ERROR_MESSAGES.interrupted });
            return;
        }
        expectedStopRef.current = false;
        startedAtRef.current = Date.now();
        abortMessageRef.current = null;
        dispatch({ type: 'BEGIN' });
        timerRef.current = window.setInterval(() => dispatch({ type: 'TICK' }), TICK_MS);
    }, [releaseResources]);

    // Подготовка: отсчёт до нуля; когда отсчёт дошёл до нуля и микрофон готов, запись начинается сама.
    useEffect(() => {
        if (state.status !== RecorderStatus.PREPARING) return undefined;
        if (state.prepareSecondsLeft > 0) {
            const timeout = window.setTimeout(() => dispatch({ type: 'PREPARE_TICK' }), TICK_MS);
            return () => window.clearTimeout(timeout);
        }
        if (state.microphoneReady) beginRecording();
        return undefined;
    }, [state.status, state.prepareSecondsLeft, state.microphoneReady, beginRecording]);

    const abort = useCallback((message: string) => {
        const recorder = recorderRef.current;
        if (!recorder || recorder.state === 'inactive') return;
        abortMessageRef.current = message;
        recorder.stop();
    }, []);

    const requestMicrophone = useCallback(async () => {
        dispatch({ type: 'START', prepareSeconds });
        const scope = { MediaRecorder, mediaDevices: navigator.mediaDevices, isSecureContext: window.isSecureContext };
        if (!isRecordingSupported(scope)) {
            const failure = describeRecordingStartFailure(null, scope);
            dispatch({ type: 'FAILED', status: failure.status, message: failure.message });
            return;
        }
        let stream: MediaStream | null = null;
        try {
            stream = await navigator.mediaDevices.getUserMedia({ audio: AUDIO_CONSTRAINTS });
            // Компонент размонтировался, пока браузер ждал разрешения: микрофон не держим.
            if (!mountedRef.current) {
                stopStream(stream);
                return;
            }
            const mimeType = pickRecordingMimeType((type) => MediaRecorder.isTypeSupported(type));
            if (mimeType === null) {
                stopStream(stream);
                dispatch({ type: 'FAILED', status: RecorderStatus.UNSUPPORTED, message: RECORDER_ERROR_MESSAGES.unsupported });
                return;
            }

            const recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: AUDIO_BITS_PER_SECOND });
            chunksRef.current = [];
            recorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    chunksRef.current.push(event.data);
                }
            };
            recorder.onstop = () => void finishRecording();
            recorder.onerror = () => {
                // Сбой записи: браузер сам останавливает рекордер и присылает stop — результат не собирается.
                abortMessageRef.current = RECORDER_ERROR_MESSAGES.interrupted;
                if (recorder.state !== 'inactive') recorder.stop();
            };
            recorderRef.current = recorder;
            streamRef.current = stream;
            mimeTypeRef.current = mimeType;
            expectedStopRef.current = false;
            abortMessageRef.current = null;
            // Микрофон получен; запись начнётся сама, когда закончится отсчёт подготовки.
            dispatch({ type: 'PERMISSION_GRANTED' });
            // Экран не должен погаснуть ни в подготовке, ни посреди ответа; если API нет — обходимся.
            try {
                wakeLockRef.current = (await navigator.wakeLock?.request('screen')) ?? null;
            } catch {
                wakeLockRef.current = null;
            }
        } catch (error) {
            stopStream(stream);
            const failure = describeRecordingStartFailure(error, scope);
            dispatch({ type: 'FAILED', status: failure.status, message: failure.message });
        }
    }, [finishRecording, prepareSeconds]);

    const start = useCallback(() => {
        if (!microphoneRequestRef.current) {
            microphoneRequestRef.current = requestMicrophone().finally(() => {
                microphoneRequestRef.current = null;
            });
        }
        return microphoneRequestRef.current;
    }, [requestMicrophone]);

    return {
        state,
        hasUnsaved: state.status === RecorderStatus.RECORDING || state.status === RecorderStatus.RECORDED,
        recording: output,
        recordingUrl,
        start,
        stop,
        abort,
    };
}
