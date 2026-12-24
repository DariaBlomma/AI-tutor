package com.aitutor.backend.dto.image;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * POST /api/image/files/upload и GET /api/image/files/{publicId}/meta -> ImageFileUploadResponse.
 * url — канонический относительный URL для tasks.context.imageUrls (/image/files/{publicId}).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ImageFileUploadResponse {

    private String publicId;

    /** Относительный URL (/image/files/{publicId}) — сохраняется в tasks.context.imageUrls как есть. */
    private String url;

    /** Имя файла у загрузившего (только для показа в UI). */
    private String originalFilename;

    /** MIME, определённый на сервере по magic bytes. */
    private String mimeType;

    private long sizeBytes;
}
