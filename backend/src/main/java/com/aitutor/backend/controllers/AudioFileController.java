package com.aitutor.backend.controllers;

import com.aitutor.backend.dto.audio.AudioFileUploadResponse;
import com.aitutor.backend.security.CustomUserDetails;
import com.aitutor.backend.services.audio.AudioFileService;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.UUID;

/**
 * Аудиофайлы, загруженные на сервер (Хранение на диске, AudioFileService). Права — в SecurityConfig:
 * заливать, читать метаданные и удалять может только учитель; воспроизведение доступно любому
 * аутентифицированному (права на конкретный файл проверяет сервис). HTMLMediaElement не умеет слать
 * Authorization, поэтому токен для /audio/** принимается query-параметром (см. JwtAuthenticationFilter).
 */
@RestController
@RequestMapping("/audio/files")
@RequiredArgsConstructor
public class AudioFileController {

    private final AudioFileService audioFileService;

    /** POST /api/audio/files/upload (multipart, поле file) -> AudioFileUploadResponse. */
    @PostMapping("/upload")
    public AudioFileUploadResponse upload(@RequestParam("file") MultipartFile file,
                                          @AuthenticationPrincipal CustomUserDetails userDetails) {
        return audioFileService.upload(file, userDetails);
    }

    /** GET /api/audio/files/{publicId} — файл для плеера: целиком (200) или срез по Range (206). */
    @GetMapping("/{publicId}")
    public void stream(@PathVariable UUID publicId,
                       @RequestHeader(value = "Range", required = false) String range,
                       @AuthenticationPrincipal CustomUserDetails userDetails,
                       HttpServletResponse response) throws IOException {
        audioFileService.stream(publicId, userDetails, range, response);
    }

    /** GET /api/audio/files/{publicId}/meta -> AudioFileUploadResponse — имя/размер файла для формы. */
    @GetMapping("/{publicId}/meta")
    public AudioFileUploadResponse getMeta(@PathVariable UUID publicId) {
        return audioFileService.getMeta(publicId);
    }

    /**
     * DELETE /api/audio/files/{publicId} — 204. Файл, на который есть живые ссылки (задание сохранено),
     * не удаляется — тоже 204: его удалит сохранение/удаление задания, когда ссылка исчезнет.
     */
    @DeleteMapping("/{publicId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID publicId) {
        audioFileService.deleteIfUnreferenced(publicId);
    }
}
