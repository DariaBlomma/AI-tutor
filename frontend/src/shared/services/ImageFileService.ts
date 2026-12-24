import type { AxiosProgressEvent } from 'axios';
import { api } from '@/core/api/AxiosInstance.ts';
import type { ImageFileUploadDto } from '@/shared/types';

// Базовый путь контроллера картинок (ImageFileController, context-path /api уже в baseURL).
const IMAGE_FILES_PATH = '/image/files';

// Картинки, загруженные на сервер (материал заданий): загрузка, метаданные, удаление.
export class ImageFileService {
    /**
     * POST /api/image/files/upload (multipart, поле file) -> ImageFileUploadResponse.
     * onProgress — процент загрузки (0–100), signal — отмена (например, при размонтировании поля).
     */
    static async uploadFile(
        file: File,
        onProgress?: (percent: number) => void,
        signal?: AbortSignal,
    ): Promise<ImageFileUploadDto> {
        const formData = new FormData();
        formData.append('file', file);
        const response = await api.post<ImageFileUploadDto>(`${IMAGE_FILES_PATH}/upload`, formData, {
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

    /** GET /api/image/files/{publicId}/meta -> ImageFileUploadResponse — имя, размер и MIME файла. */
    static async getMeta(publicId: string): Promise<ImageFileUploadDto> {
        const response = await api.get<ImageFileUploadDto>(`${IMAGE_FILES_PATH}/${encodeURIComponent(publicId)}/meta`);
        return response.data;
    }

    /** DELETE /api/image/files/{publicId} -> 204; файл, на который ссылается сохранённое задание, бэк не удаляет. */
    static async delete(publicId: string): Promise<void> {
        await api.delete<void>(`${IMAGE_FILES_PATH}/${encodeURIComponent(publicId)}`);
    }
}
