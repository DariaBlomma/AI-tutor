package com.aitutor.backend.controllers;

import com.aitutor.backend.dto.vocabulary.VocabularyCreateRequest;
import com.aitutor.backend.dto.vocabulary.VocabularyListItemResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyResponse;
import com.aitutor.backend.enums.VocabularyScope;
import com.aitutor.backend.security.CustomUserDetails;
import com.aitutor.backend.services.vocabulary.VocabularyService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Словари: список учителя с фильтрами и создание словариков со страницы урока.
 * Матчер /vocabularies/** — hasAnyRole("TEACHER", "ADMIN") в SecurityConfig.
 */
@RestController
@RequestMapping("/vocabularies")
@RequiredArgsConstructor
public class VocabularyController {

    private final VocabularyService vocabularyService;

    /** Список словарей: общие — любых авторов, индивидуальные — свои; все фильтры опциональны. */
    @GetMapping
    public List<VocabularyListItemResponse> list(
            @RequestParam(required = false) VocabularyScope scope,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long studentId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return vocabularyService.list(userDetails.getId(), scope, courseId, studentId);
    }

    /** Одно сохранение — до двух словариков (New words / Pronunciation) со страницы урока. */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public List<VocabularyResponse> create(@Valid @RequestBody VocabularyCreateRequest request,
                                           @AuthenticationPrincipal CustomUserDetails userDetails) {
        return vocabularyService.create(request, userDetails.getId());
    }
}
