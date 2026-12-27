package com.aitutor.backend.controllers;

import com.aitutor.backend.dto.vocabulary.VocabularyCreateRequest;
import com.aitutor.backend.dto.vocabulary.VocabularyResponse;
import com.aitutor.backend.security.CustomUserDetails;
import com.aitutor.backend.services.vocabulary.VocabularyService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Словарики (прототип). Пока только создание учителем на странице урока;
 * матчер /vocabularies/** — hasRole("TEACHER") в SecurityConfig.
 */
@RestController
@RequestMapping("/vocabularies")
@RequiredArgsConstructor
public class VocabularyController {

    private final VocabularyService vocabularyService;

    /** Одно сохранение — до двух словариков (New words / Pronunciation). */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public List<VocabularyResponse> create(@Valid @RequestBody VocabularyCreateRequest request,
                                           @AuthenticationPrincipal CustomUserDetails userDetails) {
        return vocabularyService.create(request, userDetails.getId());
    }
}
