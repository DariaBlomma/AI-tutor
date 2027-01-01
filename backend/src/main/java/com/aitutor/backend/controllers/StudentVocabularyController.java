package com.aitutor.backend.controllers;

import com.aitutor.backend.dto.vocabulary.StudentVocabularyListItemResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyAnswerRequest;
import com.aitutor.backend.dto.vocabulary.VocabularyAnswerResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyAttemptReportResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyAttemptSessionResponse;
import com.aitutor.backend.enums.VocabularyMode;
import com.aitutor.backend.enums.VocabularyScope;
import com.aitutor.backend.security.CustomUserDetails;
import com.aitutor.backend.services.vocabulary.StudentVocabularyService;
import com.aitutor.backend.services.vocabulary.VocabularyTrainingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * Словари ученика: список назначенных словарей (таб «Словари» в ДЗ), прохождение словаря
 * (старт/продолжение, ответы по словам, записи) и детальный отчёт по попытке.
 * Роль STUDENT обеспечена правилом /student/** в SecurityConfig.
 */
@RestController
@RequestMapping("/student/vocabularies")
@RequiredArgsConstructor
public class StudentVocabularyController {

    private final StudentVocabularyService studentVocabularyService;
    private final VocabularyTrainingService vocabularyTrainingService;

    /** Словари, назначенные ученику; фильтры по курсу, охвату и виду опциональны. */
    @GetMapping
    public List<StudentVocabularyListItemResponse> list(
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) VocabularyScope scope,
            @RequestParam(required = false) VocabularyMode mode,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return studentVocabularyService.list(userDetails.getId(), courseId, scope, mode);
    }

    /** Старт или продолжение попытки: незаконченная отдаётся с сохранёнными ответами, иначе создаётся на 10 наступивших слов. */
    @PostMapping("/{vocabularyId}/attempts")
    public VocabularyAttemptSessionResponse startAttempt(
            @PathVariable Long vocabularyId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return vocabularyTrainingService.startOrResume(userDetails.getId(), vocabularyId);
    }

    /** Печатный ответ на слово («Новые слова»). Последний ответ завершает попытку — статус в ответе. */
    @PostMapping("/attempts/{attemptId}/answers")
    public VocabularyAnswerResponse submitAnswer(
            @PathVariable Long attemptId,
            @Valid @RequestBody VocabularyAnswerRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return vocabularyTrainingService.submitAnswer(userDetails.getId(), attemptId, request);
    }

    /** Ответ записью («Произношение»): multipart file — запись, durationSeconds — её длительность. */
    @PostMapping(value = "/attempts/{attemptId}/answers/{wordId}/recording",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public VocabularyAnswerResponse uploadRecording(
            @PathVariable Long attemptId,
            @PathVariable Long wordId,
            @RequestParam(value = "file", required = false) MultipartFile recording,
            @RequestParam(value = "durationSeconds", required = false) Integer durationSeconds,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return vocabularyTrainingService.uploadRecording(userDetails.getId(), attemptId, wordId, recording,
                durationSeconds);
    }

    /** Детальный отчёт по попытке. */
    @GetMapping("/attempts/{attemptId}")
    public VocabularyAttemptReportResponse getReport(
            @PathVariable Long attemptId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return vocabularyTrainingService.getReport(userDetails.getId(), attemptId);
    }
}
