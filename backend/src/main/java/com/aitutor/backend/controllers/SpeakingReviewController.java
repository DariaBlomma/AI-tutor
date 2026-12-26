package com.aitutor.backend.controllers;

import com.aitutor.backend.dto.speaking.AudioTranscriptionDto;
import com.aitutor.backend.dto.speaking.SpeakingReviewFormDto;
import com.aitutor.backend.dto.speaking.SpeakingReviewSaveRequest;
import com.aitutor.backend.dto.speaking.WorkReviewDto;
import com.aitutor.backend.security.CustomUserDetails;
import com.aitutor.backend.services.speaking.SpeakingReviewService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/**
 * Проверка устных работ учителем (Этап 1 устной части ЕГЭ): расшифровка, баллы, ошибки, комментарий.
 * Роль TEACHER/ADMIN обеспечена правилом /teacher/** в SecurityConfig.
 * Context-path /api добавлен сервером, здесь без /api.
 */
@RestController
@RequestMapping("/teacher")
@RequiredArgsConstructor
public class SpeakingReviewController {

    private final SpeakingReviewService speakingReviewService;

    /**
     * Форма проверки устной работы: задание, вопросы/аудио, максимум балла, запись ответа ученика
     * с её автоматической расшифровкой, сохранённая проверка (если есть). Доступна и для «На проверке»,
     * и для уже проверенных (правка).
     */
    @GetMapping("/works/{workId}/speaking-review")
    public SpeakingReviewFormDto getReviewForm(@PathVariable Long workId,
                                               @AuthenticationPrincipal CustomUserDetails userDetails) {
        return speakingReviewService.getReviewForm(userDetails.getId(), workId);
    }

    /** Ручной повтор автоматической расшифровки записи ответа (кнопка «Повторить» после сбоев). */
    @PostMapping("/works/{workId}/transcription/retry")
    public AudioTranscriptionDto retryTranscription(@PathVariable Long workId,
                                                    @AuthenticationPrincipal CustomUserDetails userDetails) {
        return speakingReviewService.retryTranscription(userDetails.getId(), workId);
    }

    /** Сохранение проверки (апсерт): PENDING_REVIEW → COMPLETED; правка сохранённой — без смены статуса. */
    @PutMapping("/works/{workId}/speaking-review")
    public WorkReviewDto saveReview(@PathVariable Long workId,
                                    @Valid @RequestBody SpeakingReviewSaveRequest request,
                                    @AuthenticationPrincipal CustomUserDetails userDetails) {
        return speakingReviewService.saveReview(userDetails.getId(), workId, request);
    }
}
