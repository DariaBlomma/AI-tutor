package com.aitutor.backend.dto.audio;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * POST /api/audio/files/upload и GET /api/audio/files/{publicId}/meta -> AudioFileUploadResponse.
 * url — канонический относительный URL для tasks.context.audioUrl (/audio/files/{publicId}).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AudioFileUploadResponse {

    private String publicId;

    /** Относительный URL (/audio/files/{publicId}) — сохраняется в tasks.context.audioUrl как есть. */
    private String url;

    /** Имя файла у загрузившего (только для показа в UI). */
    private String originalFilename;

    /** MIME, определённый на сервере по magic bytes. */
    private String mimeType;

    private long sizeBytes;
}
