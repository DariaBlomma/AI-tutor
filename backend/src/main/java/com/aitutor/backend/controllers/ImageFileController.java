package com.aitutor.backend.controllers;

import com.aitutor.backend.dto.image.ImageFileUploadResponse;
import com.aitutor.backend.security.CustomUserDetails;
import com.aitutor.backend.services.image.ImageFileService;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.UUID;

/**
 * Картинки, загруженные на сервер (Хранение на диске, ImageFileService). Права — в SecurityConfig:
 * заливать, читать метаданные и удалять может только учитель; просмотр доступен любому
 * аутентифицированному (права на конкретный файл проверяет сервис). &lt;img&gt; не умеет слать
 * Authorization, поэтому токен для /image/** принимается query-параметром (см. JwtAuthenticationFilter).
 */
@RestController
@RequestMapping("/image/files")
@RequiredArgsConstructor
public class ImageFileController {

    private final ImageFileService imageFileService;

    /** POST /api/image/files/upload (multipart, поле file) -> ImageFileUploadResponse. */
    @PostMapping("/upload")
    public ImageFileUploadResponse upload(@RequestParam("file") MultipartFile file,
                                          @AuthenticationPrincipal CustomUserDetails userDetails) {
        return imageFileService.upload(file, userDetails);
    }

    /** GET /api/image/files/{publicId} — картинка для &lt;img&gt; (200, целиком). */
    @GetMapping("/{publicId}")
    public void stream(@PathVariable UUID publicId,
                       @AuthenticationPrincipal CustomUserDetails userDetails,
                       HttpServletResponse response) throws IOException {
        imageFileService.stream(publicId, userDetails, response);
    }

    /** GET /api/image/files/{publicId}/meta -> ImageFileUploadResponse — имя/размер файла для формы. */
    @GetMapping("/{publicId}/meta")
    public ImageFileUploadResponse getMeta(@PathVariable UUID publicId) {
        return imageFileService.getMeta(publicId);
    }

    /**
     * DELETE /api/image/files/{publicId} — 204. Файл, на который есть живые ссылки (задание сохранено),
     * не удаляется — тоже 204: его удалит сохранение/удаление задания, когда ссылка исчезнет.
     */
    @DeleteMapping("/{publicId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID publicId) {
        imageFileService.deleteIfUnreferenced(publicId);
    }
}
