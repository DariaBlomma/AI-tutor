import type { AxiosProgressEvent } from 'axios';
import { api } from '@/core/api/AxiosInstance.ts';
import type { AudioFileUploadDto } from '@/shared/types';

// Базовый путь контроллера аудиофайлов (AudioFileController, context-path /api уже в baseURL).
const AUDIO_FILES_PATH = '/audio/files';

// Аудиофайлы, загруженные на сервер: загрузка, метаданные, удаление.
export class AudioFileService {
    /**
     * POST /api/audio/files/upload (multipart, поле file) -> AudioFileUploadResponse.
     * onProgress — процент загрузки (0–100), signal — отмена (например, при размонтировании поля).
     */
    static async uploadFile(
        file: File,
        onProgress?: (percent: number) => void,
        signal?: AbortSignal,
    ): Promise<AudioFileUploadDto> {
        const formData = new FormData();
        formData.append('file', file);
        const response = await api.post<AudioFileUploadDto>(`${AUDIO_FILES_PATH}/upload`, formData, {
            // У экземпляра дефолтный Content-Type — application/json: с ним axios превращает FormData в JSON.
            // С multipart/form-data браузер сам подставит границу (boundary).
            headers: { 'Content-Type': 'multipart/form-data' },
            signal,
            onUploadProgress: (event: AxiosProgressEvent) => {
                if (onProgress && event.total) {
                    onProgress(Math.round((event.loaded / event.total) * 100));
                }
            },
        });
        return response.data;
    }

    /** GET /api/audio/files/{publicId}/meta -> AudioFileUploadResponse — имя, размер и MIME файла. */
    static async getMeta(publicId: string): Promise<AudioFileUploadDto> {
        const response = await api.get<AudioFileUploadDto>(`${AUDIO_FILES_PATH}/${encodeURIComponent(publicId)}/meta`);
        return response.data;
    }

    /** DELETE /api/audio/files/{publicId} -> 204; файл, на который ссылается сохранённое задание, бэк не удаляет. */
    static async delete(publicId: string): Promise<void> {
        await api.delete<void>(`${AUDIO_FILES_PATH}/${encodeURIComponent(publicId)}`);
    }
}
