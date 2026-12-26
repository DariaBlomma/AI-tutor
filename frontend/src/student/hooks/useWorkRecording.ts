import { useCallback, useEffect, useRef, useState } from 'react';
import { useAudioRecorder } from '@/shared/hooks';
import { RecorderStatus } from '@/shared/types';
import { TASK_AUDIO_FAILURE_MESSAGE } from '@/student/data';
import type { UseWorkRecordingParams, UseWorkRecordingResult } from '@/student/types';

/**
 * Запись устного ответа учеником в двух режимах.
 * Тренировка: «Начать запись» → «Остановить» → «Отправить на проверку» вручную.
 * Контрольная: подготовка с отсчётом начинается сразу при открытии задания, затем запись
 * начинается сама, вместе с аудио задания, и останавливается сама (у интервью — вместе с
 * аудио), после чего сразу уходит на проверку. Отменить подготовку нельзя; после технического
 * сбоя ученик начинает заново, при неудачной отправке — повторяет её кнопкой.
 */
export function useWorkRecording({
    flow,
    taskAudioRef,
    onSubmit,
}: UseWorkRecordingParams): UseWorkRecordingResult {
    const recorder = useAudioRecorder({
        maxSeconds: flow.maxSeconds,
        prepareSeconds: flow.prepareSeconds,
    });
    const { state, recording, start, stop, abort } = recorder;
    const isRecording = state.status === RecorderStatus.RECORDING;

    // В контрольной подготовка начинается сама, как только открылось задание.
    useEffect(() => {
        if (flow.isExam) void start();
    }, [flow.isExam, start]);

    // Свежая отправка без перезапуска эффектов: колбэк экрана меняется на каждом рендере.
    const onSubmitRef = useRef(onSubmit);
    useEffect(() => {
        onSubmitRef.current = onSubmit;
    }, [onSubmit]);

    // Аудио интервьюера в контрольной: заранее загружается, чтобы зазвучать без паузы вместе с записью,
    // а его длительность — лимит записи; она известна после загрузки метаданных.
    const [taskAudioDuration, setTaskAudioDuration] = useState<number | null>(null);
    useEffect(() => {
        const audio = flow.endsWithTaskAudio ? taskAudioRef?.current : undefined;
        if (!audio) return undefined;
        audio.preload = 'auto';
        audio.load();
        const readDuration = () => {
            setTaskAudioDuration(Number.isFinite(audio.duration) ? Math.round(audio.duration) : null);
        };
        readDuration();
        audio.addEventListener('loadedmetadata', readDuration);
        audio.addEventListener('durationchange', readDuration);
        return () => {
            audio.removeEventListener('loadedmetadata', readDuration);
            audio.removeEventListener('durationchange', readDuration);
        };
    }, [flow.endsWithTaskAudio, taskAudioRef]);

    // Аудио интервьюера закончится — запись останавливается; не смогло звучать — запись срывается.
    useEffect(() => {
        const audio = flow.endsWithTaskAudio ? taskAudioRef?.current : undefined;
        if (!audio) return undefined;
        const handleEnded = () => stop();
        const handleError = () => abort(TASK_AUDIO_FAILURE_MESSAGE);
        audio.addEventListener('ended', handleEnded);
        audio.addEventListener('error', handleError);
        return () => {
            audio.removeEventListener('ended', handleEnded);
            audio.removeEventListener('error', handleError);
        };
    }, [flow.endsWithTaskAudio, taskAudioRef, stop, abort]);

    // Запись началась — в контрольной вместе с ней звучит аудио задания; запись остановлена — аудио глушится.
    const taskAudioWasPlayingRef = useRef(false);
    useEffect(() => {
        const audio = taskAudioRef?.current;
        if (!isRecording) {
            if (audio && taskAudioWasPlayingRef.current) audio.pause();
            taskAudioWasPlayingRef.current = false;
            return undefined;
        }
        if (taskAudioWasPlayingRef.current) return undefined;
        taskAudioWasPlayingRef.current = true;
        if (!audio) return undefined;
        audio.currentTime = 0;
        void audio.play().catch(() => abort(TASK_AUDIO_FAILURE_MESSAGE));
        return undefined;
    }, [isRecording, taskAudioRef, abort]);

    // В контрольной готовая запись уходит на проверку сама — ровно один раз.
    const autoSubmitPendingRef = useRef(flow.isExam);
    const isRecorded = state.status === RecorderStatus.RECORDED;
    useEffect(() => {
        if (!isRecorded || !autoSubmitPendingRef.current || !recording) return;
        autoSubmitPendingRef.current = false;
        onSubmitRef.current(recording);
    }, [isRecorded, recording]);

    const submitRecording = useCallback(() => {
        onSubmitRef.current(recorder.recording);
    }, [recorder.recording]);

    const submitWithoutRecording = useCallback(() => {
        onSubmitRef.current(null);
    }, []);

    return {
        state,
        hasUnsaved: recorder.hasUnsaved,
        recording,
        recordingUrl: recorder.recordingUrl,
        timerLimitSeconds: flow.endsWithTaskAudio ? taskAudioDuration : flow.maxSeconds,
        start,
        stop,
        submitRecording,
        submitWithoutRecording,
    };
}
