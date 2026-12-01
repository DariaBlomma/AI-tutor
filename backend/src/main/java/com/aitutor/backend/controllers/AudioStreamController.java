package com.aitutor.backend.controllers;

import com.aitutor.backend.services.audio.AudioStreamService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Стриминг аудио Google Диска для &lt;audio&gt;: файл качается серверно и отдаётся inline
 * с поддержкой Range (перемотка). Эндпоинт закрыт аутентификацией: HTMLMediaElement не умеет
 * слать Authorization, поэтому токен принимается query-параметром (см. JwtAuthenticationFilter).
 */
@RestController
@RequestMapping("/audio")
@RequiredArgsConstructor
public class AudioStreamController {

    private final AudioStreamService audioStreamService;

    /** GET /api/audio/stream?fileId=... — аудиофайл Google Диска (206-срезы по Range). */
    @GetMapping("/stream")
    public ResponseEntity<byte[]> stream(
            @RequestParam String fileId,
            @RequestHeader(value = "Range", required = false) String range) {
        return audioStreamService.getStream(fileId, range);
    }
}
