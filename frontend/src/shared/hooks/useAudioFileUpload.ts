import { useCallback, useEffect, useRef, useState } from 'react';
import { extractErrorMessage } from '@/core/api/utils/errors.ts';
import { AudioFileService } from '@/shared/services';
import { getServerAudioPublicId, toUploadingAudioFile, validateAudioFile } from '@/shared/utils';
import type { AudioUploadState, UseAudioFileUploadParams, UseAudioFileUploadResult } from '@/shared/types';

const IDLE_STATE: AudioUploadState = { status: 'idle', progress: 0, file: null, error: null };

/**
 * Состояние поля загрузки аудио на сервер (BaseAudioUpload): загрузка с прогрессом, метаданные
 * уже загруженного файла (редактирование задания), удаление. Форма получает готовый URL файла
 * через onUploaded и работает дальше с ним; пока идёт загрузка — onUploadingChange(true).
 */
export function useAudioFileUpload({
    value,
    onUploaded,
    onRemoved,
    onUploadingChange,
}: UseAudioFileUploadParams): UseAudioFileUploadResult {
    const [state, setState] = useState<AudioUploadState>(() =>
        getServerAudioPublicId(value) ? { status: 'loading', progress: 0, file: null, error: null } : IDLE_STATE);
    /** URL файла, загруженного при работе с формой: его метаданные уже известны, запрос не нужен. */
    const uploadedUrlRef = useRef<string | null>(null);
    const requestRef = useRef<AbortController | null>(null);

    /** Показать файл, уже лежащий на сервере: метаданные по publicId; если запрос не удался — имя неизвестно, но файл на месте. */
    const showStored = useCallback((publicId: string, error: string | null) => {
        let active = true;
        setState({ status: 'loading', progress: 0, file: null, error });
        AudioFileService.getMeta(publicId)
            .then((file) => {
                if (active) setState({ status: 'done', progress: 0, file, error });
            })
            .catch(() => {
                if (active) setState({ status: 'done', progress: 0, file: null, error });
            });
        return () => {
            active = false;
        };
    }, []);

    // Значение пришло извне (редактирование задания) — подтягиваем имя и размер файла.
    useEffect(() => {
        const publicId = getServerAudioPublicId(value);
        if (!publicId) {
            setState(IDLE_STATE);
            return undefined;
        }
        if (uploadedUrlRef.current === value) return undefined;
        return showStored(publicId, null);
    }, [value, showStored]);

    // Поле размонтировалось — незавершённую загрузку прерываем (файл без задания удалит очистка на беке).
    useEffect(() => () => requestRef.current?.abort(), []);

    const uploading = state.status === 'uploading';
    useEffect(() => {
        onUploadingChange?.(uploading);
        return () => onUploadingChange?.(false);
    }, [uploading, onUploadingChange]);

    const upload = useCallback((file: File) => {
        const validationError = validateAudioFile(file);
        if (validationError) {
            // Прежний файл остаётся в поле — рядом просто показываем причину.
            setState((prev) => ({ ...prev, status: 'error', error: validationError }));
            return;
        }
        requestRef.current?.abort();
        const controller = new AbortController();
        requestRef.current = controller;
        const replacedPublicId = getServerAudioPublicId(value);
        setState({ status: 'uploading', progress: 0, file: toUploadingAudioFile(file), error: null });

        AudioFileService.uploadFile(
            file,
            (progress) => setState((prev) => (prev.status === 'uploading' ? { ...prev, progress } : prev)),
            controller.signal,
        )
            .then((uploaded) => {
                if (controller.signal.aborted) return;
                uploadedUrlRef.current = uploaded.url;
                setState({ status: 'done', progress: 0, file: uploaded, error: null });
                onUploaded(uploaded.url);
                // Заменённый файл удаляем сразу, не ждём очистки: файл сохранённого задания бэк не отдаст на удаление.
                if (replacedPublicId && replacedPublicId !== uploaded.publicId) {
                    void AudioFileService.delete(replacedPublicId).catch(() => undefined);
                }
            })
            .catch((e: Error) => {
                if (controller.signal.aborted) return;
                const error = extractErrorMessage(e) ?? 'Не удалось загрузить файл. Попробуйте ещё раз.';
                // Прежний файл остаётся в форме — возвращаем его в поле вместе с причиной сбоя.
                if (replacedPublicId) {
                    showStored(replacedPublicId, error);
                } else {
                    setState({ ...IDLE_STATE, status: 'error', error });
                }
            });
    }, [value, onUploaded, showStored]);

    const remove = useCallback(() => {
        requestRef.current?.abort();
        uploadedUrlRef.current = null;
        setState(IDLE_STATE);
        const publicId = getServerAudioPublicId(value);
        if (publicId) {
            // Файл сохранённого задания бэк не удалит — форму просто покидаем без аудио.
            void AudioFileService.delete(publicId).catch(() => undefined);
        }
        onRemoved();
    }, [value, onRemoved]);

    return { state, upload, remove };
}
