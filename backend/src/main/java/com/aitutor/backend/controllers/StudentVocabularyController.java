package com.aitutor.backend.controllers;

import com.aitutor.backend.dto.vocabulary.StudentVocabularyListItemResponse;
import com.aitutor.backend.security.CustomUserDetails;
import com.aitutor.backend.services.vocabulary.StudentVocabularyService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Словари ученика: список назначенных словарей (таб «Словари» в ДЗ).
 * Роль STUDENT обеспечена правилом /student/** в SecurityConfig.
 */
@RestController
@RequestMapping("/student/vocabularies")
@RequiredArgsConstructor
public class StudentVocabularyController {

    private final StudentVocabularyService studentVocabularyService;

    /** Словари, назначенные ученику; фильтр по курсу опционален. */
    @GetMapping
    public List<StudentVocabularyListItemResponse> list(
            @RequestParam(required = false) Long courseId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return studentVocabularyService.list(userDetails.getId(), courseId);
    }
}
